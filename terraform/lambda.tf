# Read-only API the dashboard calls for run history.
#
#   Browser on eggbuilds.com --GET--> Function URL --> Lambda --Query--> DynamoDB
#
# The function can only read the results table, and the URL only accepts
# browser requests from the dashboard's origins (CORS).

locals {
  get_runs_name = "eggbuilds-get-runs"
}

# --- Code package -----------------------------------------------------------

# Zips lambda/get-runs/ on every plan. When the code changes, the zip's hash
# changes, and Terraform knows to upload the new version.
data "archive_file" "get_runs" {
  type        = "zip"
  source_dir  = "${path.module}/../lambda/get-runs"
  output_path = "${path.module}/build/get-runs.zip"
}

# --- Logs -------------------------------------------------------------------

# Created explicitly so logs expire; Lambda's auto-created groups keep logs forever.
resource "aws_cloudwatch_log_group" "get_runs" {
  name              = "/aws/lambda/${local.get_runs_name}"
  retention_in_days = 14
}

# --- Execution role (what the function itself may do) -----------------------

data "aws_iam_policy_document" "lambda_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "get_runs" {
  name               = "${local.get_runs_name}-role"
  description        = "Execution role for the read-only run history API"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

data "aws_iam_policy_document" "get_runs" {
  # Read run history; Query only, on this one table
  statement {
    actions   = ["dynamodb:Query"]
    resources = [aws_dynamodb_table.test_runs.arn]
  }

  # Write its own logs, and only to its own log group
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.get_runs.arn}:*"]
  }
}

resource "aws_iam_role_policy" "get_runs" {
  name   = "read-test-runs"
  role   = aws_iam_role.get_runs.id
  policy = data.aws_iam_policy_document.get_runs.json
}

# --- Function -----------------------------------------------------------------

resource "aws_lambda_function" "get_runs" {
  function_name    = local.get_runs_name
  description      = "Returns recent Playwright runs for the EggBuilds dashboard"
  role             = aws_iam_role.get_runs.arn
  runtime          = "nodejs22.x" # includes the AWS SDK v3, so nothing to bundle
  handler          = "index.handler"
  filename         = data.archive_file.get_runs.output_path
  source_code_hash = data.archive_file.get_runs.output_base64sha256
  memory_size      = 128
  timeout          = 5

  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.test_runs.name
    }
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.get_runs.name
  }

  # Role permissions must exist before the function first runs
  depends_on = [aws_iam_role_policy.get_runs]
}

# --- Public URL -----------------------------------------------------------------

# With authorization_type = "NONE", the AWS provider (6.x) also adds the two
# resource-policy statements a public URL needs: lambda:InvokeFunctionUrl and
# lambda:InvokeFunction (the latter only via the URL). Don't add them again
# with aws_lambda_permission: the statement IDs collide and apply fails.
resource "aws_lambda_function_url" "get_runs" {
  function_name      = aws_lambda_function.get_runs.function_name
  authorization_type = "NONE" # public: the data shown on eggbuilds.com is public anyway

  # Browsers only let pages from these origins read the response
  cors {
    allow_origins = var.dashboard_origins
    allow_methods = ["GET"]
    max_age       = 3600
  }
}
