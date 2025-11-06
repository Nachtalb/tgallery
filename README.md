# Telegram Mini App - Image Gallery Categorizer

A Telegram Mini App for uploading, viewing, and categorizing images and videos. Built with React + TypeScript (frontend) and FastAPI + Python (backend).

## Features

- **Upload Media**: Send photos/videos to the bot via Telegram
- **Three Viewing Modes**:
  - **Gallery**: Browse all media in a grid view with category tags
  - **Bulk Edit**: Multi-select with long-press and swipe, with auto-scroll for easy bulk categorization
  - **Tinder Mode**: Swipe in any direction with a pie overlay to quickly categorize uncategorized media
- **Category Management**: Create custom categories with colors
- **Shared Pool**: All media is global (shared between authorized users)
- **User Access Control**: Restrict access by Telegram user ID

## Tech Stack

### Frontend
- React 18
- TypeScript
- React Router
- Axios
- Telegram WebApp SDK (@twa-dev/sdk)
- Vite

### Backend
- Python 3.8+
- FastAPI
- python-telegram-bot
- SQLite (aiosqlite)
- Local file storage

## Project Structure

```
tgallery/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── api.py          # FastAPI endpoints
│   │   ├── bot.py          # Telegram bot handlers
│   │   └── database.py     # Database models and queries
│   ├── main.py             # Application entry point
│   ├── requirements.txt
│   └── uploads/            # Media storage (created automatically)
├── src/
│   ├── components/
│   │   └── Navigation.tsx
│   ├── pages/
│   │   ├── Gallery.tsx     # Gallery view mode
│   │   ├── BulkEdit.tsx    # Bulk edit mode
│   │   ├── Tinder.tsx      # Tinder swipe mode
│   │   └── Categories.tsx  # Category management
│   ├── api.ts              # API client
│   ├── types.ts            # TypeScript types
│   ├── App.tsx
│   └── main.tsx
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and Yarn
- Python 3.8+
- A Telegram Bot Token (get it from [@BotFather](https://t.me/botfather))
- Your Telegram User ID (get it from [@userinfobot](https://t.me/userinfobot))

### 1. Clone and Install Dependencies

```bash
# Install frontend dependencies
yarn install

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..
```

### 2. Configure Environment Variables

Create `.env` file in the `backend/` directory:

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
TELEGRAM_TOKEN=your_bot_token_here
ALLOWED_USERS=123456789,987654321
BOT_API_URL=http://localhost:8081  # Optional: for local telegram-bot-api server
```

Create `.env` file in the root directory for the frontend:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:8000
```

### 3. Set Up Telegram Bot

1. Create a bot with [@BotFather](https://t.me/botfather)
2. Copy the bot token to `backend/.env`
3. Get your Telegram User ID from [@userinfobot](https://t.me/userinfobot)
4. Add your user ID to `ALLOWED_USERS` in `backend/.env`

### 4. Create a Mini App

1. In [@BotFather](https://t.me/botfather), use `/newapp`
2. Select your bot
3. Set the app name and description
4. For development, use `https://your-dev-url` (you'll need ngrok or similar)
5. For production, use your deployed frontend URL

### 5. Run the Application

**Backend (Terminal 1):**

```bash
cd backend
python main.py
```

The backend will start on `http://localhost:8000`

**Frontend (Terminal 2):**

```bash
yarn dev --host
```

The frontend will start on `https://localhost:5173` (with SSL)

### 6. Development with Local telegram-bot-api (Optional)

For handling larger files, you can run a local telegram-bot-api server:

```bash
# Clone and build telegram-bot-api
git clone https://github.com/tdlib/telegram-bot-api.git
cd telegram-bot-api
mkdir build
cd build
cmake -DCMAKE_BUILD_TYPE=Release ..
cmake --build . --target install

# Run the server
telegram-bot-api --local --api-id=YOUR_API_ID --api-hash=YOUR_API_HASH
```

Then set `BOT_API_URL=http://localhost:8081` in your backend `.env` file.

### 7. Expose for Testing

For testing on a real Telegram client, you'll need to expose your local server:

**Option 1: ngrok**
```bash
ngrok http 5173
```

**Option 2: cloudflared**
```bash
cloudflared tunnel --url http://localhost:5173
```

Update your Mini App URL in [@BotFather](https://t.me/botfather) with the public URL.

## Usage

1. **Upload Media**: Send photos or videos directly to your bot in Telegram
2. **Open the Mini App**: Click the menu button in the bot or use the app link
3. **Create Categories**: Go to the Categories tab and create your categories (e.g., "Vacation", "Family", "Work")
4. **Categorize Media**:
   - **Gallery Mode**: View all media with their categories
   - **Bulk Edit Mode**: Long-press on an item, then drag to select multiple items. Tap "Categorize" to assign categories
   - **Tinder Mode**: Swipe in any direction - a pie chart overlay will show your categories, swipe toward the slice to categorize

## API Endpoints

### Media
- `GET /api/media` - Get all media (supports `uncategorized_only`, `limit`, `offset`)
- `GET /api/media/{id}` - Get specific media item
- `DELETE /api/media/{id}` - Delete media item
- `POST /api/media/categorize` - Bulk categorize media

### Categories
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category
- `DELETE /api/categories/{id}` - Delete category
- `POST /api/media/{id}/categories` - Add category to media
- `DELETE /api/media/{id}/categories/{category_id}` - Remove category from media

## Development

### Frontend Development

```bash
yarn dev
```

### Backend Development

The backend auto-reloads with uvicorn's reload feature (already configured).

### Building for Production

```bash
# Frontend
yarn build

# Serve the built files (can use any static file server)
yarn preview
```

## Deployment

### Frontend
- Deploy to Vercel, Netlify, or any static hosting
- Set `VITE_API_URL` to your backend URL

### Backend
- Deploy to Railway, Render, DigitalOcean, or any VPS
- Set environment variables
- Ensure the uploads directory is persistent

### Bot Configuration
- Update the Mini App URL in [@BotFather](https://t.me/botfather) to your production URL

## Features in Detail

### Gallery Mode
- Grid view of all media
- Shows category tags on each item
- Click to view full size
- Supports both photos and videos

### Bulk Edit Mode
- Long-press on any item to enter selection mode
- Drag over multiple items to select them
- Auto-scroll when dragging near screen edges
- Bulk categorize or delete selected items

### Tinder Mode
- Shows only uncategorized media
- Swipe in any direction
- Pie chart overlay displays all categories
- Each category occupies a slice of the pie
- Swipe towards a slice to categorize

### Category Management
- Create unlimited custom categories
- Assign colors to categories
- Delete categories (except "Delete")
- Color picker with presets

## License

MIT

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## Support

For issues or questions, please open an issue on GitHub.
