import { FaDatabase, FaSearch, FaBrain } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import styles from './page.module.css';

export default function Page() {
  // Standard React component - no Next.js specific code

  // const initialized = await checkInitialization();
  // Note: In standard React, we would use useEffect for async operations
  // instead of using await directly in the component function

  // if (!initialized) {
  //   return <InitializationFlow />;
  // }

  return (
    <div className={styles.welcomeContainer}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Knowledge Graph Assistant</h1>
        <p className={styles.subtitle}>Your intelligent companion for document management and knowledge discovery</p>
      </div>

      <div className={styles.features}>
        <div className={styles.featureCard}>
          <FaDatabase className={styles.featureIcon} />
          <h2>Document Management</h2>
          <p>Upload, organize, and manage your documents with ease</p>
          <Link to="/documents" className={styles.featureLink}>
            Browse Documents →
          </Link>
        </div>

        <div className={styles.featureCard}>
          <FaSearch className={styles.featureIcon} />
          <h2>Smart Search</h2>
          <p>Find information across your documents instantly</p>
          <Link to="/documents" className={styles.featureLink}>
            Start Searching →
          </Link>
        </div>

        <div className={styles.featureCard}>
          <FaBrain className={styles.featureIcon} />
          <h2>Knowledge Graph</h2>
          <p>Visualize connections between your documents</p>
          <Link to="/documents/graph" className={styles.featureLink}>
            Explore Graph →
          </Link>
        </div>
      </div>

      <div className={styles.cta}>
        <Link to="/documents/upload" className={styles.ctaButton}>
          Upload Your First Document
        </Link>
      </div>
    </div>
  );
}
