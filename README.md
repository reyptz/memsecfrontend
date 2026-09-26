# Next.js Admin Dashboard Template

A clean, modern, and production-ready Admin Dashboard starter template built with **Next.js 16**, **React 19**, **Tailwind CSS v4**, and **next-intl** for internationalization.

## Features

- ⚡ **Next.js 16** (App Router) + **React 19** + **TypeScript**
- 🎨 **Tailwind CSS v4** styling with dark mode support
- 🌐 **Internationalization (next-intl)** with multi-language & RTL support
- 📊 Interactive Data Visualization with **ApexCharts**
- 📅 Event & Scheduling components with **FullCalendar**
- 🧩 Modular UI Components (Modals, Tables, Forms, Badges, Cards, Avatars, etc.)
- 📱 Responsive and Mobile-friendly layout

## Stack

- **Framework**: Next.js 16 (App Router)
- **UI & Styling**: Tailwind CSS v4, Vanilla CSS
- **Localization**: next-intl v4
- **Charts**: ApexCharts / react-apexcharts
- **Icons**: Custom SVG icons compiled with `@svgr/webpack`

## Getting Started

### Prerequisites

- Node.js >= 20.9.0
- npm, yarn, or pnpm

### Installation

1. Install dependencies:

```bash
npm install
```

2. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Build

To create a production build:

```bash
npm run build
```

To run the production build locally:

```bash
npm run start
```

## Project Structure

```text
src/
├── app/                  # App Router localized routes ([locale])
├── components/           # UI, Form, and feature components
├── context/              # React Context (Sidebar, Theme)
├── hooks/                # Custom React hooks
├── i18n/                 # next-intl configuration & navigation
├── icons/                # SVG icons barrel
├── layout/               # Shell layout (Header, Sidebar)
├── messages/             # i18n translation dictionaries
└── utils/                # Helper utilities
```

## License

MIT License.
