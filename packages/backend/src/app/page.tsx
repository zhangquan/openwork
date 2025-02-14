
import InitializationFlow from './components/InitializationFlow';
import { FaDatabase, FaSearch, FaBrain } from 'react-icons/fa';
import Link from 'next/link';
import styles from './page.module.css';
import { checkInitialization } from './actions/initialization';

export default async function Page() {

  // const initialized = await checkInitialization();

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
          <Link href="/documents" className={styles.featureLink}>
            Browse Documents →
          </Link>
        </div>

        <div className={styles.featureCard}>
          <FaSearch className={styles.featureIcon} />
          <h2>Smart Search</h2>
          <p>Find information across your documents instantly</p>
          <Link href="/documents" className={styles.featureLink}>
            Start Searching →
          </Link>
        </div>

        <div className={styles.featureCard}>
          <FaBrain className={styles.featureIcon} />
          <h2>Knowledge Graph</h2>
          <p>Visualize connections between your documents</p>
          <Link href="/documents/graph" className={styles.featureLink}>
            Explore Graph →
          </Link>
        </div>
      </div>

      <div className={styles.cta}>
        <Link href="/documents/upload" className={styles.ctaButton}>
          Upload Your First Document
        </Link>
      </div>
    </div>
  );
}
