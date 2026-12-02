# Emails you if AWS spending for the whole account heads past a monthly limit.
# This project should cost close to $0; the alert is a safety net in case
# something is misconfigured or the public API gets hammered.
#
# Note: budgets alert, they don't stop spending.

resource "aws_budgets_budget" "monthly" {
  name         = "eggbuilds-monthly-cost"
  budget_type  = "COST"
  limit_amount = var.monthly_budget_usd
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  # Actual spend has passed 80% of the limit
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [var.budget_alert_email]
  }

  # AWS forecasts the month will end over the limit
  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.budget_alert_email]
  }
}
