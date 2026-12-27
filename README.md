# QHQ Motors Invoice Desk

A responsive, browser-only invoice maker for QHQ Motors car rentals. Add customer identity and contact details, choose Alto, Altis, or Mehran, enter the rental time, days, fuel level, and amount, then download a customer-named PDF.

## Run locally

```sh
npm install
npm run dev
```

## Build for deployment

```sh
npm run build
npm run preview
```

Deploy the repository to Vercel with the default Vite settings. The production build is output to `dist`.

## Invoice privacy

Invoice details are used in the browser to render the preview and generate a PDF. The app has no database, account, API, or invoice-history storage. Saving downloads a PDF to the device using a filename based on the customer's name; the user can choose where the browser saves it. Alto's cell count is configurable under **Admin: set Alto fuel cells** and stored in this browser on this device. Altis and Mehran use an E-to-F analog dial with a draggable fuel-level slider; invoice details are only included in the downloaded PDF.

## Requirements

Node.js 22.12 or newer.