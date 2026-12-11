-- (a) PENDING transfers older than 1 hour
SELECT t.id,
       c.full_name AS customer,
       r.full_name AS recipient,
       t.amount,
       t.fee,
       t.total,
       t.created_at
FROM transfers t
JOIN customers c ON c.id = t.customer_id
JOIN recipients r ON r.id = t.recipient_id
WHERE t.status = 'PENDING'
  AND t.created_at < now() - interval '1 hour'
ORDER BY t.created_at;

-- (b) Total amount and fees per customer this month, highest first
-- Every status counts for now. Remove one from the list to leave it out.
-- The month starts at midnight in Harare, whatever the server timezone is.
SELECT c.id,
       c.full_name AS customer,
       SUM(t.amount) AS total_amount,
       SUM(t.fee) AS total_fees
FROM customers c
JOIN transfers t ON t.customer_id = c.id
WHERE t.status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED')
  AND t.created_at >= date_trunc('month', now(), 'Africa/Harare')
GROUP BY c.id, c.full_name
ORDER BY total_amount DESC;

-- (c) Customers who have never sent a transfer
SELECT c.id, c.full_name AS customer, c.email
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM transfers t WHERE t.customer_id = c.id
)
ORDER BY c.full_name;
