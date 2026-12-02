# Values printed after `terraform apply` (and by `terraform output`).

output "table_name" {
  value = aws_dynamodb_table.test_runs.name
}

output "circleci_role_arn" {
  description = "Set as AWS_ROLE_ARN in CircleCI so jobs can assume this role"
  value       = aws_iam_role.circleci_results_writer.arn
}

output "runs_api_url" {
  description = "Public URL the dashboard fetches run history from"
  value       = aws_lambda_function_url.get_runs.function_url
}

output "state_bucket" {
  description = "S3 bucket holding Terraform state"
  value       = aws_s3_bucket.tf_state.bucket
}

output "table_arn" {
  description = "Used later to scope IAM permissions to this one table"
  value       = aws_dynamodb_table.test_runs.arn
}
