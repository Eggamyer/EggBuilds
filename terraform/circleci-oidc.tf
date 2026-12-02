# Lets CircleCI jobs get short-lived AWS credentials without stored keys.
#
# How it works:
#   1. Every CircleCI job gets a signed token ($CIRCLE_OIDC_TOKEN) that says
#      which org, project and user it's running for.
#   2. The job sends that token to AWS STS (AssumeRoleWithWebIdentity).
#   3. AWS checks the token's signature against the provider below and the
#      conditions in the role's trust policy, then returns credentials that
#      expire in an hour.

locals {
  circleci_issuer = "oidc.circleci.com/org/${var.circleci_org_id}"
}

# Tells AWS to trust tokens issued by CircleCI for this org.
# No thumbprint is needed: AWS verifies CircleCI's certificate itself.
resource "aws_iam_openid_connect_provider" "circleci" {
  url            = "https://${local.circleci_issuer}"
  client_id_list = [var.circleci_org_id] # CircleCI sets the token audience to the org ID
}

# Trust policy: WHO may assume the role.
# Only tokens for this org AND this one project are accepted; any other
# CircleCI project (yours or anyone else's) is rejected.
data "aws_iam_policy_document" "circleci_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.circleci.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${local.circleci_issuer}:aud"
      values   = [var.circleci_org_id]
    }

    # Subject looks like org/<org-id>/project/<project-id>/user/<user-id>;
    # the wildcard allows any user, including the nightly scheduler.
    condition {
      test     = "StringLike"
      variable = "${local.circleci_issuer}:sub"
      values   = ["org/${var.circleci_org_id}/project/${var.circleci_project_id}/user/*"]
    }
  }
}

resource "aws_iam_role" "circleci_results_writer" {
  name                 = "eggbuilds-circleci-results-writer"
  description          = "Assumed by CircleCI (eggbuilds-automation) to record Playwright runs"
  assume_role_policy   = data.aws_iam_policy_document.circleci_trust.json
  max_session_duration = 3600 # 1 hour, the minimum
}

# Permissions policy: WHAT the role may do once assumed.
# Only add items to the results table. No reads, updates, deletes or
# access to anything else.
data "aws_iam_policy_document" "write_results" {
  statement {
    actions   = ["dynamodb:PutItem"]
    resources = [aws_dynamodb_table.test_runs.arn]
  }
}

resource "aws_iam_role_policy" "write_results" {
  name   = "write-test-runs"
  role   = aws_iam_role.circleci_results_writer.id
  policy = data.aws_iam_policy_document.write_results.json
}
