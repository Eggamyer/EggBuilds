# Configures the AWS provider. Credentials come from your `aws login`
# session; nothing secret is stored in these files.

provider "aws" {
  region = var.region

  # Tags added to every resource this project creates, so they're easy
  # to find in the AWS console and in billing.
  default_tags {
    tags = {
      Project   = "eggbuilds"
      ManagedBy = "terraform"
    }
  }
}
