# DocuChain

**Check whether a digital document is genuine, using a blockchain instead of trusting one central office.**

DocuChain stores a document on IPFS, records its fingerprint in an Ethereum smart contract, and lets an authorised verifier approve or reject it. If someone changes even one character of the file, its fingerprint changes and it no longer matches the approved record.

Final Year Project, Bachelor of Computer Science (Hons) in Cybersecurity, Multimedia University, 2025.

![Solidity](https://img.shields.io/badge/Solidity-0.8.26-363636?logo=solidity)
![React](https://img.shields.io/badge/React-TypeScript-3178C6?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![IPFS](https://img.shields.io/badge/IPFS-Pinata-65C2CB?logo=ipfs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-profiles-47A248?logo=mongodb&logoColor=white)

![A verifier reviewing documents: approved, auto-verified, rejected and pending](docs/screenshots/verifier-review.png)

## Contents

- [How it works](#how-it-works)
- [Roles](#roles)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)
- [API](#api)
- [Security design and limits](#security-design-and-limits)

## How it works

```mermaid
flowchart TD
    A[User uploads a document] --> B[Server pins it to IPFS]
    B --> C[IPFS returns a CID,<br/>the file's fingerprint]
    C --> D[Smart contract<br/>records the request]
    D --> E{Is the CID on the<br/>trusted list?}
    E -- Yes --> F[Approved automatically]
    E -- No --> G[Pending]
    G --> H{Verifier decides}
    H -- Accept --> I[Approved]
    H -- Reject --> J[Rejected]
```

A **CID** (content identifier) is worked out from the content of the file itself. The same file always gives the same CID when it is uploaded the same way, and an edited file gives a different one. That is what makes tampering visible.

## Roles

The admin and verifier rules are enforced by the smart contract itself, not only by the web page.

| Role | Who | Can do |
|---|---|---|
| **Admin** | The account that deployed the contract | Add and remove verifiers, add and remove trusted documents |
| **Verifier** | Accounts added by the admin | Accept or reject pending requests, once each |
| **User** | Any connected wallet with a profile | Upload documents, request verification, see history, download and share |

The admin cannot approve a request unless the admin account is also added as a verifier.

## Features

- **Automatic approval** for documents the admin has already registered as trusted
- **Manual review** by a verifier for everything else
- **Decisions are final:** a request that has been approved or rejected cannot be changed
- **Record on the chain** of who asked, who decided and when it was requested
- **Email code (OTP)** when a user creates a profile
- **Share links** to a document through an IPFS gateway

| Trusted documents | Manage verifiers |
|---|---|
| ![Admin page for trusted documents](docs/screenshots/trusted-documents.png) | ![Admin page for adding and removing verifiers](docs/screenshots/manage-verifiers.png) |

*Screenshots use sample data on a local test chain.*

## Tech stack

| Layer | Technology |
|---|---|
| Smart contract | Solidity, Truffle, Ganache |
| Web app | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, ethers.js, web3.js |
| Server | Node.js, Express, Nodemailer |
| Document storage | IPFS through Pinata |
| User profiles | MongoDB |
| Wallet | MetaMask |

## Run it locally

### You need

- [Node.js](https://nodejs.org) 22.12 or newer
- [Ganache](https://archive.trufflesuite.com/ganache/), a local test blockchain
- Truffle: `npm install -g truffle`
- The [MetaMask](https://metamask.io) browser extension
- A MongoDB database, a [Pinata](https://pinata.cloud) API key, and a Gmail account with an [app password](https://support.google.com/accounts/answer/185833)

### 1. Get the code

```bash
git clone https://github.com/Sr7nyx/DocuChain.git
cd DocuChain

cd server
npm install
cd ../verifichain-main
npm install
cd ..
```

### 2. Add your own keys

```bash
cp server/.env.example server/.env
```

Open `server/.env` and fill in the values. This file is ignored by Git. Keep it that way.

| Variable | What it is |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `PINATA_API_KEY` | Pinata API key |
| `PINATA_SECRET_API_KEY` | Pinata secret key |
| `EMAIL_USER` | Gmail address that sends the codes |
| `EMAIL_PASS` | Gmail **app password**, not the normal password |

### 3. Start the local blockchain

Open Ganache and choose **Quickstart**. It must use port **7545** and network ID **5777**, because the web app looks for that network ID. From a terminal instead:

```bash
npx ganache --port 7545 --networkId 5777
```

### 4. Deploy the contract

```bash
cd truffle
truffle migrate --reset
cd ..
```

Then copy the result to the three places that read it. The file names are not all the same, and capital letters matter on Linux:

```bash
mkdir -p server/contracts
cp truffle/build/contracts/DocumentVerification.json server/contracts/documentVerification.json
cp truffle/build/contracts/DocumentVerification.json verifichain-main/src/abi/documentVerification.json
cp truffle/build/contracts/DocumentVerification.json "verifichain-main/smart contract/DocumentVerification.json"
```

Repeat this step every time you deploy again, because the contract address changes.

### 5. Connect MetaMask

1. Add a network with RPC URL `http://127.0.0.1:7545` and chain ID `1337`.
2. Import the **first** Ganache account with its private key. This is the admin.
3. Import two more accounts to act as a verifier and a user.

Use Ganache accounts for testing only. Never send real funds to them.

### 6. Start the app

```bash
# terminal 1
cd server
npm start          # http://localhost:3001

# terminal 2
cd verifichain-main
npm run dev        # http://localhost:8080
```

Open **http://localhost:8080** and approve the MetaMask connection.

### Try the full flow

1. As the **admin**, open *Add Verifier* and add your second account.
2. As the **admin**, open *Trusted CID* and register a document.
3. As the **user**, create a profile, then upload that same document. It is approved straight away.
4. As the **user**, upload a different document. It stays pending.
5. As the **verifier**, open *Verifier* and accept or reject it.

## Project structure

```text
DocuChain/
├── truffle/                     smart contract project
│   ├── contracts/               DocumentVerification.sol
│   ├── migrations/              deploy script
│   └── truffle-config.js        network and compiler settings
├── server/                      Express API
│   ├── server.js                uploads, downloads, sharing, email codes
│   ├── routes/ controllers/ models/   user profiles
│   ├── config/db.js             MongoDB connection
│   └── .env.example             copy to .env
├── verifichain-main/            React web app
│   ├── src/pages/               home, verifier, add verifier, trusted documents, share
│   ├── src/components/          upload, history, profile, navigation
│   ├── src/contexts/            MetaMask and contract connection
│   ├── src/abi/                 contract file used by some pages
│   └── smart contract/          contract file used by the wallet connection
└── docs/screenshots/
```

`truffle/contracts/DocumentVerification.sol` is the version to use. The `.sol` file inside `verifichain-main/smart contract/` is an earlier one, and `server/backup.js` is an earlier server.

## API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/UploadDocumentVerify/` | Upload a file (up to 10 MB) and pin it to IPFS |
| `GET` | `/downloadVerifyDocument/:cid` | Download a document |
| `GET` | `/GetFileName/:cid` | Original file name for a CID |
| `GET` | `/api/trusted-cids` | Uploaded documents that are on the trusted list |
| `POST` | `/api/generate-share-link/:hash` | Create a public link |
| `GET` | `/api/shared-document/:token` | Open a shared document |
| `POST` | `/api/send-otp` | Email a code |
| `POST` | `/api/verify-otp` | Check a code |
| `POST` | `/api/register` | Create or update a profile |
| `POST` | `/api/signIn` | Look up a profile by wallet address |

## Security design and limits

**What protects the records**

- Admin and verifier actions are checked inside the contract with `onlyOwner` and `onlyVerifier`
- A request can only be decided while it is pending
- Only the CID and the file name go on the chain, not the document itself

**What this version does not do.** It is a student prototype for a local test network, so it is not ready for real documents.

- **Files on IPFS are public.** Anyone who has the CID can open the document, so encrypt before upload if the content is private.
- **The API does not check who is calling.** Profile and upload endpoints trust the wallet address they are given. A signed wallet message would fix this.
- **Email codes do not expire on the server,** although the email says five minutes. There is also no limit on attempts.
- **The admin is one account.** If its key is lost or stolen, there is no recovery. A multi-signature wallet would be safer.
- **No automated tests for this contract are included.** The files in `truffle/test/` are Truffle's default example.

## Author

**Sunterresaa** · [Portfolio](https://portfolio.sunterresa.workers.dev) · [GitHub](https://github.com/Sr7nyx)

## License

MIT
