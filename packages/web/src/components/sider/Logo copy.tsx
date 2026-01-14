'use client';

import styles from './Logo.module.css';
import { useSidebar } from '@/components/contexts/SidebarContext';

export default function Logo() {
  const { collapsed } = useSidebar();

  return (
    <div className={styles.logoContainer}>
      <div className={styles.logoIcon}>
        <svg viewBox="0 0 24 24" fill="none" className={styles.logoSvg}>
          {/* AI Face Base */}
          <path
            d="M12 3.5C7.58172 3.5 4 7.08172 4 11.5C4 15.9183 7.58172 19.5 12 19.5C16.4183 19.5 20 15.9183 20 11.5C20 7.08172 16.4183 3.5 12 3.5Z"
            fill="url(#gradient-face)"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          {/* AI Eyes */}
          <path
            className={styles.eyes}
            d="M9 10.5C9 11.3284 8.32843 12 7.5 12C6.67157 12 6 11.3284 6 10.5C6 9.67157 6.67157 9 7.5 9C8.32843 9 9 9.67157 9 10.5Z
               M18 10.5C18 11.3284 17.3284 12 16.5 12C15.6716 12 15 11.3284 15 10.5C15 9.67157 15.6716 9 16.5 9C17.3284 9 18 9.67157 18 10.5Z"
            fill="currentColor"
          />
          {/* Circuit Lines */}
          <path
            className={styles.circuits}
            d="M6 14.5C9 16.5 15 16.5 18 14.5M8 7.5L6.5 6M16 7.5L17.5 6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Energy Rings */}
          <circle
            cx="12"
            cy="11.5"
            r="9"
            className={styles.energyRing1}
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
          <circle
            cx="12"
            cy="11.5"
            r="10"
            className={styles.energyRing2}
            stroke="currentColor"
            strokeWidth="0.5"
            strokeDasharray="3 3"
          />
          {/* Gradient Definition */}
          <defs>
            <linearGradient id="gradient-face" x1="4" y1="3.5" x2="20" y2="19.5">
              <stop offset="0%" stopColor="rgba(0, 122, 255, 0.2)" />
              <stop offset="100%" stopColor="rgba(88, 86, 214, 0.2)" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {!collapsed && <span className={styles.logoText}>Knowly</span>}
    </div>
  );
} 