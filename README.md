# Cheffin

Cheffin is a mobile-first, AI-driven visual platform designed for effortless recipe discovery, meal planning, and culinary inspiration with a dedicated focus on healthy ingredients.

## Tech stack

- Frontend: React, TypeScript, and Vite
- Backend: FastAPI and Strawberry GraphQL
- Database: MongoDB

## Backend layout

Backend code is grouped by responsibility under `backend/app`:

```text
app/
  api/       HTTP routes
  core/      configuration and security
  db/        database client and access
  graphql/   GraphQL schema composition, admin/import resolvers, and request context
  recipes/   Recipe validation, GraphQL mutations, and import services
  main.py    FastAPI application setup
```

Admin account tooling lives in `backend/scripts`. The application entrypoint
remains `app.main:app`.

## Getting started

You will need Node.js with npm, Python 3.10 or later, and access to the
project's MongoDB Atlas cluster.

### Configure the backend

From the repository root, create `backend/.env` and set `MONGO_URI` and
`JWT_SECRET`. Keep these values private; they are used only by the backend and
must not be committed or exposed to the frontend.

```dotenv
MONGO_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<at-least-32-random-bytes>
```

The database name defaults to `cheffin`. Do not commit `backend/.env`.
Email verification uses Mailgun. Set these values in `backend/.env`; use the
authorized-recipient sandbox domain for preview testing:

```dotenv
MAILGUN_API_KEY=<your Mailgun API key>
MAILGUN_DOMAIN=<your Mailgun sending domain>
MAILGUN_FROM_EMAIL=<verified sender address>
BACKEND_BASE_URL=http://localhost:8000
FRONTEND_BASE_URL=http://localhost:5173
```

`BACKEND_BASE_URL` is the public base URL of the API and is used by verification
links. In production, set it to the deployed backend URL.
For Mailgun's EU region, set `MAILGUN_API_BASE_URL=https://api.eu.mailgun.net`.
Registration creates an unverified account and sends a 24-hour verification
link. Password sign-in is blocked until the link is used; Google sign-in remains
verified through Google.
Ingredient-based nutrition estimates use the USDA FoodData Central API. Set
`USDA_FDC_API_KEY` in `backend/.env` to enable the nutrition lookup.
Volume amounts use matching USDA portions where available, with limited density
fallbacks for water, broth/stock, plain dairy milk, and cooking oils. Other
unmatched or ambiguous measurements require a gram amount.
Recipe drafting uses the OpenAI API. Set `OPENAI_API_KEY` in `backend/.env`;
recipe import fails with a configuration error without it. The model defaults
to `gpt-4o-mini`; set `RECIPE_LLM_MODEL` to use another model that supports
JSON mode.
When captions are unavailable, audio is transcribed with the OpenAI model
`gpt-4o-mini-transcribe` (set `TRANSCRIPTION_MODEL` in `backend/.env` to change
it). This fallback is limited to videos up to 30 minutes and 24 MB of audio.

### Start the backend

In a PowerShell terminal from the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`. Open `http://localhost:8000/graphql`
to use the GraphQL interface.

### Start the frontend

Open a second terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (`http://localhost:5173`). The
frontend currently connects to the backend at `http://localhost:8000/graphql`.

## Recipe creation API

Authenticated users can create private drafts or publish recipes through the
`createRecipe` GraphQL mutation. It stores the title, optional description, non-empty
ingredients, optional preparation steps, positive integer preparation time and
servings, meal type, and an optional JPG/PNG image up to 10 MB in MongoDB.
Recipes are associated with the authenticated user and are private by default.
The owner can publish a draft through `publishRecipe`; `publicRecipes` returns
only published recipes, including to unauthenticated visitors. Existing recipes
without a visibility flag remain private.
Users can create collections, list their own collections, and assign a recipe
only to one of their own collections. Collection names are unique per user,
case-insensitively.

The manual recipe form requires a meal type and offers Save and Publish actions.
Imported recipes include a suggested meal type for review. My recipes includes
status filters and an action to publish drafts. Discovery shows published
recipes alongside samples; published recipes do not yet have dietary, cuisine,
difficulty, or rating data, and bookmarks there are temporary. Mutations
require a bearer access token, as provided by the existing sign-in flow.

The meal planner supports week and month navigation, adding and removing
recipes, and clearing all planned meals for the displayed dates after
confirmation. In month view this includes adjacent-month dates visible in the
calendar; recipes remain in your library. It can also generate a weekly plan
with AI from recipes you own or have
saved. AI suggestions are reviewed before they are added; you can remove
suggestions, request another recipe for a removed suggestion, or discard the
preview. Replacement suggestions require another owned or saved recipe for
the same meal type. AI generation only fills empty meal slots
and requires `OPENAI_API_KEY` to be configured on the backend.

Published recipe details show the creator's name and profile photo. Profile
photos are saved to the account when the profile is saved; JPEG and PNG images
up to 10 MB are supported. To share a photo previously saved only in the
browser, open the profile editor and save the profile.

## Recipe importing

The authenticated recipe editor can import YouTube videos with English,
Bosnian, or German captions. The backend uses OpenAI to create
a recipe draft from those captions; review it in the editor before saving it to
your personal library. If captions are unavailable, the backend downloads the
video audio and transcribes it with OpenAI; YouTube may block
caption or audio retrieval from the backend.
Saved imports link to the source video in recipe details. Older imports can
show the link when their original YouTube thumbnail is still available.

## Frontend commands

Run these from `frontend/`:

```powershell
npm run dev      # Start the development server
npm run build    # Type-check and build for production
npm run lint     # Check code with Oxlint
npm run preview  # Preview the production build
```
