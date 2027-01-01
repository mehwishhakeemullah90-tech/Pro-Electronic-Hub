# Save customer numbers to a Google Sheet (optional backup)

Every customer is already saved in the website's database and shown in the admin panel under **Leads**. This Google Sheet is an optional extra copy: the site only sends to it when `LEADS_URL` is filled in.

Do this once. Use the shop's own Google account, because the customer list will belong to it.

1. Go to [sheets.new](https://sheets.new) and name the sheet, for example **PEH Customers**. Do not share it publicly.
2. Open **Extensions → Apps Script**.
3. Delete the code shown there, paste in everything from `Code.gs` (in this folder) and save.
4. Click **Deploy → New deployment**. Click the gear icon and choose **Web app**.
5. Set **Execute as** to **Me** and **Who has access** to **Anyone**. This only lets the website add customers. It does not let anyone see your sheet.
6. Click **Deploy** and approve the permissions. If Google says the app is not verified, choose **Advanced → Go to project**. It is your own script.
7. Copy the **Web app URL** (it ends in `/exec`).
8. Paste it between the quotes of `LEADS_URL` in `src/lib/whatsapp.js`, then deploy the website again.
9. Test it: tap the green button on the website, enter your own number and check that a row appears in the **Customers** tab.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.

## Sending discounts

- Filter the **Offers** column to **Yes** and message only those customers.
- When someone replies STOP, type `STOP` in their **Offers** cell. The website will not change it back.
- In the free **WhatsApp Business** app, a broadcast only reaches customers who have saved your number in their contacts, and list sizes are limited.
- For larger campaigns, use the official **WhatsApp Business Platform** (paid per message). Avoid unofficial bulk-sender tools, which can get your number banned.
