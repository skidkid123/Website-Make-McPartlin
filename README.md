# C McPartlin Plastering review backend

This package contains the website and a Cloudflare Pages Functions + D1 backend. Customers can submit a 1–5 star rating and a review. New reviews wait for approval; approved reviews appear on the site and update the displayed average and count. The initial calculation includes the existing TheBestOf Ealing score of 5.0 from 56 reviews. New submissions are stored separately in your own D1 database; they do not post to or change TheBestOf.

## What is included

- `index.html` and the two slider photos: the website with the review form and live score.
- `functions/api/reviews.js`: public rating and review API.
- `functions/api/admin/reviews.js`: protected review moderation API.
- `admin.html`: private moderation screen at `/admin.html`.
- `schema.sql`: D1 table setup.

## Step-by-step Cloudflare setup

### 1. Unzip the package

Unzip `mcpartlin-review-backend.zip`. Keep the files together. The root of the folder should contain `index.html`, `admin.html`, `schema.sql`, and the `functions` folder. Do not upload the outer folder as an extra nested level.

### 2. Put the files in GitHub

Cloudflare Pages Functions need a Git-connected project; dashboard Direct Upload does not deploy the Functions folder. Create a new GitHub repository, choose **Add file → Upload files**, upload the unzipped files and folders from the package root, then commit the upload to the main branch.

### 3. Create the Cloudflare Pages project

In Cloudflare, open **Workers & Pages → Create application → Pages → Connect to Git**. Authorise GitHub if prompted and select the repository you just created. Choose **None** for the framework preset. Leave the build command blank and set the build output directory to `.`. Create the project and wait for the first deployment to complete.

### 4. Create the review database

In Cloudflare, open **Workers & Pages → D1 SQL Database → Create database**. Name it `mcpartlin-reviews`. Open its Console/SQL editor and run the full contents of `schema.sql` from this package.

### 5. Connect the database to Pages

Open your Pages project, then **Settings → Bindings → Add → D1 database**. Set the variable name to `DB`, choose `mcpartlin-reviews`, save, and redeploy the project. The name must be exactly `DB`.

### 6. Add the private admin token

Create a long random token in a password manager. In the Pages project, open **Settings → Variables and Secrets** and add `ADMIN_TOKEN` as a **secret** for the Production environment. Save it and redeploy. Keep the token private and do not put it in GitHub or in the website code.

### 7. Open the live site

Use the `pages.dev` address shown by Cloudflare. Submit a test review on the website. It will be held for approval, so it will not affect the score yet.

### 8. Approve incoming reviews

Visit `https://YOUR-SITE.pages.dev/admin.html`, enter the secret token, load pending reviews, and approve genuine reviews. Approval publishes the review and recalculates the score. Rejected reviews stay hidden and do not affect the score.

### 9. Optional custom domain

When you are ready, add your domain from the Pages project under **Custom domains**. Complete the DNS steps Cloudflare shows. The backend continues to use the same `/api/...` routes.

## How the rating is calculated

The page starts with the displayed 5.0/5 average across 56 reviews from TheBestOf Ealing. For arithmetic, the backend treats that displayed baseline as exactly 5.0 × 56; because TheBestOf shows a rounded score, the combined average is an approximation until new site reviews make up a larger share. Each approved review submitted through this site is added to that starting total. The page rounds the result to one decimal place and increases the count. New website reviews do not appear on TheBestOf, and TheBestOf's average does not automatically include reviews stored here.

## Important

- Use the built-in admin page and keep the admin token private.
- Add `ADMIN_TOKEN` as a Cloudflare secret, not a normal public variable.
- The first score is based on the 5.0/56 figure already on the site. If you later want to remove that starting count and show only reviews submitted on this website, edit `BASE_COUNT` and `BASE_TOTAL` in `functions/api/reviews.js` and update the initial numbers in `index.html`.
- Pages Functions in this package require Git integration; do not choose the Direct Upload project type.
