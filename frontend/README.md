# Ottorpus Frontend

A modern React dashboard for managing and organizing Slack links with AI-powered content processing.

## 🎨 Design Theme

The frontend follows the **Sonatus Command Center** design language:

- **Dark theme** with sophisticated color palette
- **Blue primary colors** (#3b82f6, #2563eb)
- **Clean card-based layout** with subtle shadows
- **Modern typography** using Inter font
- **Intuitive navigation** with sidebar and header

## 🚀 Features

### 📊 Dashboard

- **Platform overview** with key metrics
- **Recent links** table with status indicators
- **Quick actions** for common tasks
- **Real-time statistics** and progress tracking

### 🔗 Links Management

- **Advanced filtering** by channel, status, and search
- **Content type indicators** (video, docs, repos)
- **AI-generated summaries** for processed content
- **Status tracking** (processed, processing, failed)
- **Tag system** for categorization

### 📈 Analytics

- **Weekly activity charts** with visual bars
- **Content type distribution** with color coding
- **Top channels** and contributors ranking
- **Growth metrics** and trend indicators

## 🛠️ Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **React Router** for navigation
- **React Query** for data fetching
- **Lucide Icons** for consistent iconography
- **React Hot Toast** for notifications

## 🎯 Component Architecture

```
src/
├── components/
│   └── Layout.tsx          # Main layout with sidebar & header
├── pages/
│   ├── Dashboard.tsx       # Overview page with metrics
│   ├── Links.tsx          # Links management page
│   └── Analytics.tsx      # Analytics & insights page
├── hooks/                 # Custom React hooks
├── services/             # API service layer
├── types/                # TypeScript definitions
└── utils/                # Helper functions
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Development

The dev server runs on `http://localhost:3000` with:

- ⚡ Hot Module Replacement (HMR)
- 🔍 TypeScript checking
- 🎨 Tailwind CSS compilation
- 📱 Responsive design testing

## 🎨 Design System

### Colors

- **Primary**: Blue (#3b82f6, #2563eb)
- **Background**: Dark (#0c1015, #1a1e2e)
- **Text**: White (#ffffff), Gray (#a0aec0)
- **Status Colors**: Green (success), Yellow (warning), Red (error)

### Components

- **Cards**: `card` class with hover effects
- **Buttons**: `btn-primary`, `btn-secondary`
- **Inputs**: `input` class with focus states
- **Sidebar**: `sidebar-item` with active states

### Typography

- **Headings**: Bold Inter font
- **Body**: Regular Inter font
- **Labels**: Medium weight for emphasis

## 📱 Responsive Design

- **Mobile First**: Optimized for mobile devices
- **Tablet**: Adaptive layouts for medium screens
- **Desktop**: Full feature set with optimal spacing
- **Large Screens**: Enhanced layouts for wide displays

## 🔧 Configuration

### Tailwind Config

Custom color palette and component classes in `tailwind.config.js`

### Vite Config

- Path aliases (`@/` for `src/`)
- Development server settings
- Build optimizations

### TypeScript

- Strict mode enabled
- Path mapping configured
- React JSX support

## 📋 Next Steps

1. **Install dependencies**: `npm install`
2. **Start dev server**: `npm run dev`
3. **Connect to backend**: Update API endpoints
4. **Test responsiveness**: Check on different devices
5. **Deploy**: Build and deploy to your hosting platform

## 🎯 Features to Implement

- [ ] Real API integration
- [ ] User authentication
- [ ] Real-time updates via WebSocket
- [ ] Dark/light theme toggle
- [ ] Advanced search with filters
- [ ] Bulk actions for links
- [ ] Export functionality
- [ ] Mobile app navigation
- [ ] Performance monitoring
- [ ] Error boundary handling

Perfect for your hackathon demo! 🏆
