import dotenv from "dotenv";
dotenv.config();

const Token = process.env.TOKEN_SECRET;

export async function sendEmail({
  toEmail,
  //toName,
  subject,
  body,
  text,
  from = { email: "newsletter@filmatlas.online", name: "Whisperer" },
}) {
  if (!Token) throw new Error("Token not set");

  const payload = {
    from,
    to: {
      email: toEmail,
      //name: toName || "Recipient",
    },
    subject,
    html: body, 
    text: text || "Please view this email in an HTML-compatible client.",
  };

  const response = await fetch("https://api.sender.net/v2/message/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${Token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Sender.net API Error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data;
}
