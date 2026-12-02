# Which Terraform version and which providers (plugins) this project needs.
# `terraform init` reads this and downloads the AWS provider into .terraform/.

terraform {
  required_version = ">= 1.10"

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
