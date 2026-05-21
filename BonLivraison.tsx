@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --radius: 0.5rem;
    --sidebar-background: 0 0% 98%;
    --sidebar-foreground: 240 5.3% 26.1%;
    --sidebar-primary: 240 5.9% 10%;
    --sidebar-primary-foreground: 0 0% 98%;
    --sidebar-accent: 240 4.8% 95.9%;
    --sidebar-accent-foreground: 240 5.9% 10%;
    --sidebar-border: 220 13% 91%;
    --sidebar-ring: 217.2 91.2% 59.8%
  }

  .dark {
    --sidebar-background: 240 5.9% 10%;
    --sidebar-foreground: 240 4.8% 95.9%;
    --sidebar-primary: 224.3 76.3% 48%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 240 3.7% 15.9%;
    --sidebar-accent-foreground: 240 4.8% 95.9%;
    --sidebar-border: 240 3.7% 15.9%;
    --sidebar-ring: 217.2 91.2% 59.8%
  }

  * {
    @apply border-slate-700/50;
  }

  body {
    @apply bg-slate-900 text-slate-100;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: rgba(15, 23, 42, 0.5);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: rgba(249, 115, 22, 0.4);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(249, 115, 22, 0.6);
}

/* Custom input styling */
input[type="date"]::-webkit-calendar-picker-indicator {
  filter: invert(1);
  opacity: 0.6;
}

input[type="date"]::-webkit-calendar-picker-indicator:hover {
  opacity: 1;
}

/* Animation utilities */
@keyframes pulse-soft {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

.animate-pulse-soft {
  animation: pulse-soft 2s ease-in-out infinite;
}

/* Chart tooltip styling */
.recharts-tooltip-wrapper {
  outline: none;
}

/* Custom select arrow */
select {
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
  background-position: right 0.75rem center;
  background-repeat: no-repeat;
  background-size: 1.25em 1.25em;
  padding-right: 2.5rem;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}

/* Glass effect */
.glass {
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  background-color: rgba(15, 23, 42, 0.75);
}

/* Industrial pattern overlay */
.industrial-pattern {
  background-image:
    linear-gradient(30deg, rgba(249, 115, 22, 0.02) 12%, transparent 12.5%, transparent 87%, rgba(249, 115, 22, 0.02) 87.5%, rgba(249, 115, 22, 0.02)),
    linear-gradient(150deg, rgba(249, 115, 22, 0.02) 12%, transparent 12.5%, transparent 87%, rgba(249, 115, 22, 0.02) 87.5%, rgba(249, 115, 22, 0.02)),
    linear-gradient(30deg, rgba(249, 115, 22, 0.02) 12%, transparent 12.5%, transparent 87%, rgba(249, 115, 22, 0.02) 87.5%, rgba(249, 115, 22, 0.02)),
    linear-gradient(150deg, rgba(249, 115, 22, 0.02) 12%, transparent 12.5%, transparent 87%, rgba(249, 115, 22, 0.02) 87.5%, rgba(249, 115, 22, 0.02)),
    linear-gradient(60deg, rgba(6, 182, 212, 0.03) 25%, transparent 25.5%, transparent 75%, rgba(6, 182, 212, 0.03) 75%, rgba(6, 182, 212, 0.03)),
    linear-gradient(60deg, rgba(6, 182, 212, 0.03) 25%, transparent 25.5%, transparent 75%, rgba(6, 182, 212, 0.03) 75%, rgba(6, 182, 212, 0.03));
  background-size: 80px 140px;
  background-position: 0 0, 0 0, 40px 70px, 40px 70px, 0 0, 40px 70px;
}

img {
  object-position: top;
}

.fixed {
  position: fixed;
}

/* Number input remove arrows */
input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type="number"] {
  -moz-appearance: textfield;
}
