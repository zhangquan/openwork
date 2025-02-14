import styles from './Logo.module.css';
import Title from 'antd/lib/typography/Title';


export default function Logo() {
  return (
    <div className={styles.logoContainer}>
      <div className={styles.logoIcon}>
        <svg viewBox="0 0 24 24" fill="none" className={styles.logoSvg}>
          <path
            d="M12 2L2 7L12 12L22 7L12 2Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M2 17L12 22L22 17"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M2 12L12 17L22 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <Title level={4} className={styles.logoText}>
        Knowledge Graph
      </Title>
    </div>
  );
} 