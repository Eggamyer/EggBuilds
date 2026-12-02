# Stores one item per Playwright run.
#
#   pk = "RUN#nightly" or "RUN#push"   (which kind of run)
#   sk = ISO timestamp, e.g. "2026-12-02T03:00:00Z"
#
# Querying one pk returns that kind of run already sorted by time, which is
# exactly what the dashboard's history chart needs.

resource "aws_dynamodb_table" "test_runs" {
  name         = var.table_name
  billing_mode = "PAY_PER_REQUEST" # on-demand: pay per read/write, nothing when idle

  hash_key  = "pk" # partition key
  range_key = "sk" # sort key

  # Only key attributes are declared here. Other fields (pass/fail counts,
  # commit SHA, ...) are added freely when items are written.
  attribute {
    name = "pk"
    type = "S" # string
  }

  attribute {
    name = "sk"
    type = "S"
  }
}
