# Inputs for this project. Each has a default, so `terraform plan` works
# without passing anything; override with -var or a .tfvars file.

variable "region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-east-1"
}

variable "circleci_org_id" {
  description = "CircleCI organization ID (Organization Settings > Overview)"
  type        = string
  default     = "cf37cee2-976a-435a-8ca3-30e4675c36ad"
}

variable "circleci_project_id" {
  description = "CircleCI project ID for eggbuilds-automation (Project Settings > Overview)"
  type        = string
  default     = "760980b2-79d6-4413-8f21-214cfd8e97b0"
}

variable "table_name" {
  description = "DynamoDB table that stores Playwright run results"
  type        = string
  default     = "eggbuilds-test-runs"
}
