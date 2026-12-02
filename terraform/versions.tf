# Which Terraform version and which providers (plugins) this project needs.
# `terraform init` reads this and downloads the AWS provider into .terraform/.

terraform {
  required_version = ">= 1.10"

  # Where Terraform keeps its state: the S3 bucket from state-bucket.tf.
  # Backend settings can't use variables, so the values are written out here.
  backend "s3" {
    bucket       = "eggbuilds-tfstate-413899823414"
    key          = "eggbuilds/terraform.tfstate" # path of the state file in the bucket
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true # S3 lock file stops two applies running at once (Terraform 1.10+)
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0" # any 6.x release, but not 7.0
    }

    # Zips the Lambda source code (see lambda.tf)
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.0"
    }
  }
}
