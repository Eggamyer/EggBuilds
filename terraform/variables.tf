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

variable "dashboard_origins" {
  description = "Origins allowed to call the run history API from a browser (CORS)"
  type        = list(string)
  default = [
    "https://eggbuilds.com",
    "https://www.eggbuilds.com",
    "http://127.0.0.1:5501", # VS Code Live Server, for local dashboard work
  ]
}

variable "monthly_budget_usd" {
  description = "Monthly AWS spend (USD) that triggers budget alerts"
  type        = string
  default     = "5"
}

# No default on purpose: this repo is public, so the address lives in
# terraform.tfvars (gitignored). See terraform.tfvars.example.
variable "budget_alert_email" {
  description = "Email address that receives budget alerts"
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.budget_alert_email))
    error_message = "budget_alert_email must be an email address."
  }
}

variable "table_name" {
  description = "DynamoDB table that stores Playwright run results"
  type        = string
  default     = "eggbuilds-test-runs"
}
