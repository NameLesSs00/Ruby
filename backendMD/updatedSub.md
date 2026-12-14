Subscriptions


POST
/api/subscriptions


Parameters
Try it out
No parameters

Request body

application/json
Example Value
Schema
{
  "clientId": 0,
  "commissionCoachId": 0,
  "commissionType": "Value",
  "commissionValue": 0,
  "clientType": "Academy",
  "subscriptionType": "Sessions",
  "startDate": "2026-12-14",
  "endDate": "2026-12-14",
  "totalSessions": 0,
  "amount": 0,
  "discountAmount": 0,
  "paidAmount": 0,
  "payments": [
    {
      "paymentMethod": "Cash",
      "amount": 0
    }
  ],
  "notes": "string"
}
Responses
Code	Description	Links
200	
OK

Media type

text/plain
Controls Accept header.
Example Value
Schema
{
  "message": "string",
  "data": {
    "id": 0,
    "clientId": 0,
    "clientName": "string",
    "commissionCoachId": 0,
    "commissionCoachName": "string",
    "clientType": "Academy",
    "subscriptionType": "Sessions",
    "startDate": "2026-12-14",
    "endDate": "2026-12-14",
    "totalSessions": 0,
    "usedSessions": 0,
    "amount": 0,
    "discountAmount": 0,
    "finalAmount": 0,
    "paidAmount": 0,
    "remainingAmount": 0,
    "paymentStatus": "Unpaid",
    "status": "Active",
    "createdAt": "2026-12-14T11:57:06.710Z",
    "notes": "string"
  }
}
No links

GET
/api/subscriptions



GET
/api/subscriptions/{id}



PUT
/api/subscriptions/{id}


Parameters
Try it out
Name	Description
id *
integer($int32)
(path)
id
Request body

application/json
Example Value
Schema
{
  "clientId": 0,
  "commissionCoachId": 0,
  "commissionType": "Value",
  "commissionValue": 0,
  "clientType": "Academy",
  "subscriptionType": "Sessions",
  "startDate": "2026-12-14",
  "endDate": "2026-12-14",
  "totalSessions": 0,
  "amount": 0,
  "discountAmount": 0,
  "paidAmount": 0,
  "payments": [
    {
      "paymentMethod": "Cash",
      "amount": 0
    }
  ],
  "notes": "string"
}