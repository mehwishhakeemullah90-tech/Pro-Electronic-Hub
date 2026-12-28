# Pro Electronic Hub – React + Tailwind CSS

A fast, responsive catalogue for **84 verified Haier models** in 5 categories, built with **React 19, Vite, Tailwind CSS v4 and React Router**.

It has the same design, data and features as the HTML version, now split into reusable React components.

## 1. First-time setup (VS Code)

You need **Node.js 20 or newer**. Check it in a terminal with `node -v`. If it is missing, install the **LTS** version from nodejs.org.

1. Unzip the file, then in VS Code choose **File → Open Folder** and pick `pro-electronic-hub-react`.
2. Open the terminal with **Terminal → New Terminal** (or press <kbd>Ctrl</kbd> + <kbd>`</kbd>).
3. Install the packages (only needed once):
   ```bash
   npm install
   ```
4. Start the website:
   ```bash
   npm run dev
   ```
5. Open the link it prints, usually **http://localhost:5173**. Every time you save a file, the page updates by itself.

To stop the server, click in the terminal and press <kbd>Ctrl</kbd> + <kbd>C</kbd>.

## 2. Pages (routes)

| Page | URL | File |
|---|---|---|
| Home | `/` | `src/pages/Home.jsx` |
| All products + search | `/products?q=HRF-438&cat=refrigerators` | `src/pages/Products.jsx` |
| Category | `/category/refrigerators` | `src/pages/Category.jsx` |
| Product details | `/product/hrf-438ifga` | `src/pages/ProductDetail.jsx` |
| Compare (up to 3) | `/compare` or `/compare?ids=hrf-438ifga,hrf-578tbg` | `src/pages/Compare.jsx` |
| About, Contact, Dealers | `/about`, `/contact?model=HR-66B`, `/dealers` | `src/pages/…` |
| 404 | any other URL | `src/pages/NotFound.jsx` |

Category slugs: `refrigerators`, `air-conditioners`, `washing-machines`, `led-tvs`, `deep-freezers`.

## 3. Folder structure

```
src/
  main.jsx               App start: router + compare provider
  App.jsx                All routes
  index.css              Tailwind import + brand colours (@theme)
  data/products.json     ALL product data (edit this one file)
  lib/catalog.js         Helpers to read products and categories
  context/CompareContext.jsx  Compare list (saved in the browser)
  hooks/useDocumentTitle.js   Sets the browser tab title
  components/            Header, Footer, ProductCard, Button, Tabs …
  pages/                 One file per page
public/
  images/products/       Product photos go here
scripts/
  download-images.mjs    Downloads the official photos
```

## 4. Change colours and fonts

Open `src/index.css`. The `@theme` block holds the brand colours, for example `--color-brand-600: #0755c9;`.

Change a value there and every `bg-brand-600`, `text-brand-600` and `border-brand-600` on the site updates. The blue gradient lives in `@utility bg-grad`.

## 5. Add the product photos (one command)

Haier blocks its images from being shown directly on other websites, so the site uses **local copies** in `public/images/products/`. Until they are downloaded, every card shows *Photo coming soon*.

```bash
npm run images
```

- This downloads the 77 official square photos with the exact filenames the site expects, unedited.
- The 7 products without a confirmed photo keep the placeholder.
- Before going live, check these 3 photos by eye: **HRF-346EPB** (should be black), **HRF-438EPB** and **HRF-538IAPA+**.
- ⚠️ Confirm with Haier Pakistan or your distributor that you may use their images on your website.

## 6. Editing products

All product data is in **`src/data/products.json`**. This is the only file you edit; no copying to another file is needed.

- `specs` holds the official Haier specifications. Values that read **`Pending Haier confirmation`** are highlighted in orange on the site.
- `featured` controls the 8 cards in the home page **Featured products** section.
- `reviewNote` holds internal notes that are not shown on the site.
- **No MRP prices** are stored or shown, on purpose.

## 7. Before launch – to do

Search the project for `TODO` (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd>) to find each spot.

- [ ] Run `npm run images` and check the 3 photos listed above
- [ ] Confirm image permission with Haier
- [ ] Add real address, phone, email and hours (`Footer.jsx` and `Contact.jsx`)
- [ ] Connect the customer list Google Sheet so WhatsApp numbers are saved (`docs/whatsapp/SETUP.md`)
- [ ] Add real dealers (`DealerLocator.jsx`)
- [ ] Add news articles, or remove the News section (`Home.jsx`)
- [ ] Get Haier to confirm the values marked *Pending Haier confirmation*

## 8. Build and deploy (GitHub → Vercel)

```bash
npm run build      # creates the dist/ folder
npm run preview    # check the built site locally
```

1. Push the project to GitHub.
2. In Vercel, choose **Add New → Project** and import the repo. Vercel detects **Vite** by itself: the build command is `npm run build` and the output folder is `dist`.
3. `vercel.json` is already included, so links such as `/product/hr-66b` keep working when the page is refreshed. For Netlify, `public/_redirects` does the same job.

## 9. API and database (PostgreSQL)

The website still reads `src/data/products.json`. The API serves the same data from PostgreSQL 19 and is not used by any page yet.

**First time:** copy `.env.example` to `.env` and put your postgres password in `DATABASE_URL`. `.env` is never committed. Then run:

```bash
npm run db:setup     # creates the tables and loads products.json
```

**Start the API:** `npm run server`, then open **http://localhost:4001/api/health**. It should show `{"ok":true,"db":"connected","products":84}`. It restarts by itself when you save a server file. Stop it with <kbd>Ctrl</kbd> + <kbd>C</kbd>.

The API uses port **4001**, because the "Local" app already uses port 4000 on this PC. To change it, edit `PORT` in `.env` and the `/api` proxy in `vite.config.js`. While `npm run dev` is running, the site can also reach the API at `/api/...` through that proxy.

| Address | Returns |
|---|---|
| `/api/health` | Database status and number of products |
| `/api/categories` | All categories |
| `/api/products` | All products. Optional: `?category=refrigerators`, `?sort=price_asc`, `price_desc` or `default` |
| `/api/products/hr-66b` | One product, or a 404 message |
| `/api/featured` | The home page featured list |

**After editing products.json:** run `npm run db:seed`. It empties the tables and reloads them in one step. If anything in the file is wrong, it says what and leaves the database unchanged. If prices or products were changed in the admin panel since the last `npm run db:export`, it refuses, so those changes are not lost: export first, or add `-- --force` to throw them away.

**See the tables in pgAdmin:** go to Servers → PostgreSQL 19 → Databases → pro_electronic_hub → Schemas → public → Tables. Right-click a table, then View/Edit Data → All Rows.


## 10. Live site: Vercel + Neon

The website loads its products from the API (`src/lib/api.js`). If the API fails or takes longer than 4 seconds, it uses the built-in copy in `src/data/products.json`, so pages are never empty.

- **API on Vercel:** `api/index.js` runs the Express app as a serverless function in Singapore (`sin1`, next to the Neon database). `vercel.json` sends `/api/...` to it and every other address to the website.
- **Database:** Neon. In Vercel, under **Settings → Environment Variables**, `DATABASE_URL` must be the Neon **pooled** connection string. SSL is switched on automatically.
- **Loading or updating data in Neon:** put the pooled string in `.env` as `NEON_DATABASE_URL`, then run:

```bash
npm run db:setup:neon   # first time: create tables and load products.json
npm run db:seed:neon    # after editing products.json
npm run db:check:neon   # compare row counts with products.json
```

These scripts connect to Neon's direct address by themselves. The live site may show the old data for up to about a minute after a re-seed, because API answers are cached briefly.

**Adding a custom domain later:** add it in Vercel. To call the API from another website, list it in `CORS_ORIGINS` in Vercel's environment variables.

## 11. Admin panel (edit products and prices)

Open **/admin/login** on the site (locally: http://localhost:5173/admin/login, with `npm run server` running). Only one admin exists: the email and password set in the environment variables below. After 8 hours you are signed out automatically. Five wrong passwords lock sign-in for 15 minutes.

**What you can do:** change prices (ex-tax + sales tax must equal the MRP), see each product's price history, edit the name, series, review note, specifications, photo order and main photo, mark a product as featured, and update many prices at once from a CSV file (you see a preview first and confirm). Products are never added or deleted from the admin panel, and new photos cannot be uploaded.

**Set it up (once per computer and once in Vercel).** Add these to `.env` (and in Vercel under Settings → Environment Variables):

| Name | What to put |
| --- | --- |
| `ADMIN_EMAIL` | the email you sign in with |
| `ADMIN_PASSWORD_HASH` | the output of `npm run admin:hash` (never the password itself) |
| `SESSION_SECRET` | the output of `npm run admin:secret` |

```bash
npm run admin:hash     # type your password twice (hidden); it prints only the hash
npm run admin:secret   # prints a new random secret
npm run db:migrate     # creates the admin tables (Neon: npm run db:migrate:neon)
```

In `.env`, put the hash in single quotes, because it contains `$` signs: `ADMIN_PASSWORD_HASH='$2b$12$...'`. In Vercel, paste it without quotes. Changing `SESSION_SECRET` signs everyone out.

**If you can't sign in:** the sign-in page says why when the server is not set up (it names the setting, never its value). Also:

```bash
npm run admin:verify       # checks your password against the hash, and your email against ADMIN_EMAIL: MATCH / NO MATCH
npm run admin:unlock:neon  # shows the sign-in lock on Neon and clears it after you type yes (local: admin:unlock)
```

On Vercel, open the deployment's **Logs** and search for "Admin sign-in refused" to see why a sign-in failed. After changing a setting in Vercel, **Redeploy**: a deployment keeps the settings it was built with.

**Keep the backup copy up to date.** The site falls back to `src/data/products.json` if the database cannot be reached, so after editing in the admin panel, update that file:

```bash
npm run db:export:neon   # after editing on the live site (Neon)
npm run db:export        # after editing locally
npm run db:export -- --check   # only report whether the file is out of date
```

Then commit `src/data/products.json` and push. Do this after each batch of price changes, for example at the end of the day you updated prices.

#   P r o - E l e c t r o n i c - H u b  
 