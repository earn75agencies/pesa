import express from "express";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json());

const port = 3000;



// 🔹 Generate Access Token
app.get("/token", async (req, res) => {
  const secret = process.env.CONSUMER_SECRET;
  const key = process.env.CONSUMER_KEY;
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");

  try {
    const response = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${auth}`,
        },
      }
    );
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 🔹 STK Push
app.post("/stkpush", async (req, res) => {
  const { phone, amount } = req.body;

  const auth = Buffer.from(
    `${process.env.CONSUMER_KEY}:${process.env.CONSUMER_SECRET}`
  ).toString("base64");

  try {
    // 1️⃣ Get access token
    const tokenResponse = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      { headers: { Authorization: `Basic ${auth}` } }
    );
    const token = tokenResponse.data.access_token;

    // 2️⃣ Format timestamp
    const timestamp = new Date()
      .toISOString()
      .replace(/[-T:\.Z]/g, "")
      .slice(0, 14);

    // 3️⃣ Create password
    const password = Buffer.from(
      process.env.SHORTCODE + process.env.PASSKEY + timestamp
    ).toString("base64");

    // 4️⃣ Send STK push request
    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      {
        BusinessShortCode: process.env.SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: process.env.SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: process.env.CALLBACK_URL,
        AccountReference: "TestPayment",
        TransactionDesc: "Testing STK Push",
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    res.json(response.data);
  } catch (error) {
   if (error.response) {
  console.error("M-PESA ERROR:", error.response.data);
  res.status(400).json(error.response.data);
} else {
  console.error("GENERAL ERROR:", error.message);
  res.status(500).json({ error: error.message });
}
  }
});


app.listen(port, () => console.log(`Server running on port ${port}`));
