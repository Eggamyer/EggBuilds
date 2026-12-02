# S3 bucket that stores this project's Terraform state (see the backend
# block in versions.tf).
#
# The bucket is managed by the same state it stores. That's a common setup:
# it was created while state was still local, then state was migrated in.
#
# State files can contain sensitive values, so the bucket is private,
# encrypted, versioned (to recover from a bad apply) and TLS-only.

resource "aws_s3_bucket" "tf_state" {
  # Bucket names are global across all AWS accounts; the account ID keeps it unique
  bucket = "eggbuilds-tfstate-${data.aws_caller_identity.current.account_id}"

  # Deleting this bucket would delete Terraform's memory of everything here.
  # Terraform refuses to plan its destruction while this is set.
  lifecycle {
    prevent_destroy = true
  }
}

data "aws_caller_identity" "current" {}

# Keep every previous version of the state file
resource "aws_s3_bucket_versioning" "tf_state" {
  bucket = aws_s3_bucket.tf_state.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Old versions are only needed for recovery; drop them after 90 days
resource "aws_s3_bucket_lifecycle_configuration" "tf_state" {
  bucket = aws_s3_bucket.tf_state.id

  rule {
    id     = "expire-old-state-versions"
    status = "Enabled"
    filter {}

    noncurrent_version_expiration {
      noncurrent_days = 90
    }
  }

  depends_on = [aws_s3_bucket_versioning.tf_state]
}

resource "aws_s3_bucket_server_side_encryption_configuration" "tf_state" {
  bucket = aws_s3_bucket.tf_state.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Never allow public access, even by mistake
resource "aws_s3_bucket_public_access_block" "tf_state" {
  bucket = aws_s3_bucket.tf_state.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Reject any request that isn't over HTTPS
data "aws_iam_policy_document" "tf_state_tls_only" {
  statement {
    sid     = "DenyInsecureTransport"
    effect  = "Deny"
    actions = ["s3:*"]
    resources = [
      aws_s3_bucket.tf_state.arn,
      "${aws_s3_bucket.tf_state.arn}/*",
    ]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}

resource "aws_s3_bucket_policy" "tf_state" {
  bucket = aws_s3_bucket.tf_state.id
  policy = data.aws_iam_policy_document.tf_state_tls_only.json

  # Apply the public access block first so the policy is never evaluated without it
  depends_on = [aws_s3_bucket_public_access_block.tf_state]
}
