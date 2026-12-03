# Part A — Brightline supplier API review

## 1. Order flow

First, check `GET /stock/{sku}` for each product code and compare the requested quantity with the stock Brightline marks as available. Then save our marketplace order reference and send it with the delivery address and items to `POST /orders`. Save the order number Brightline returns. Follow the order through Brightline's status notifications, and check `GET /orders/{order_id}` if an update is missing or the customer asks for the latest status. Use our Brightline API key on each API call.

## 2. Five questions for Brightline

| Area | Question and impact |
| --- | --- |
| Catalogue completeness | The catalogue returns 100 products per page. How do we identify the last page, and can changes during an import cause products to be missed? |
| Request limits | How many requests may we send, and how long should we wait if we exceed the limit? This helps us keep catalogue updates running without disrupting order placement. |
| Stock reservation | When is stock set aside for us, and how will we know if it sells out between checking availability and placing the order? This affects when we can promise stock to a customer. |
| Duplicate orders | If we send the same marketplace reference again, will you return the original order? Can we look up an order by that reference when we have no Brightline order number? |
| Status notifications | How do we get the signing secret and verify a notification? When do you resend missed notifications, and can messages arrive twice or out of order? |

## 3. Order submission times out

Keep the original reference and show the order as pending confirmation. Brightline may have received the order even though we got no reply. The documented lookup needs Brightline's order number, so ask Brightline to check our marketplace reference. If they find it, save their order number and resume tracking. Resend using the same reference only if Brightline confirms the first request created no order or guarantees the repeat cannot create a second one. Otherwise, keep the order pending and have someone follow up with Brightline.
