import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './HomePage.module.css';
import logo_image from '../../assets/biophotic_logo_main.png';

const HomePage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('chlorosense');

  const handleExploreModel = () => {
    navigate('/solutions?model=chlorosense');
  };

  const handleExploreAgroNova = () => {
    navigate('/solutions?model=agronova');
  };

  return (
    <div className={styles.homePage}>
      {/* Navigation */}
      <nav className={styles.navigation}>
        <div className={styles.navContainer}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>
              <img src={logo_image} draggable="false" alt="Biophotic Logo" className={styles.logoImage} />
            </span>
            <span className={styles.logoText}>Biophotic</span>
          </div>
          <ul className={styles.navLinks}>
            <li><a href="#home" className={styles.navLink}>Home</a></li>
            <li><a href="#features" className={styles.navLink}>Features</a></li>
            <li><a href="#solutions" className={styles.navLink}>Solutions</a></li>
            <li><a href="#contact" className={styles.navLink}>Contact</a></li>
          </ul>
          <button className={styles.ctaButton} onClick={() => navigate('/solutions')}>
            Try Models
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={styles.hero} id="home">
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroContent}>
          <div className={styles.heroEyebrow}>AI Agriculture Intelligence</div>
          <h1 className={styles.heroTitle}>
            Precision Models for<br />Plant Health & Yield
          </h1>
          <p className={styles.heroSubtitle}>
            Advanced machine learning systems for real-time plant health monitoring, seasonal analysis, and crop optimization
          </p>
          <div className={styles.heroButtons}>
            <button className={styles.primaryButton} onClick={() => navigate('/solutions')}>
              Explore Models
            </button>
            <button className={styles.secondaryButton} onClick={() => navigate('/solutions?model=chlorosense')}>
              Try ChloroSense
            </button>
          </div>
        </div>
        <div className={styles.heroStats}>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>98%</h3>
            <p className={styles.statLabel}>Prediction Accuracy</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>11</h3>
            <p className={styles.statLabel}>Parameters Analyzed</p>
          </div>
          <div className={styles.statItem}>
            <h3 className={styles.statNumber}>99.97%</h3>
            <p className={styles.statLabel}>ROC-AUC Score</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features} id="features">
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Capabilities</span>
            <h2 className={styles.sectionTitle}>Advanced AI Models</h2>
            <p className={styles.sectionSubtitle}>
              Cutting-edge machine learning solutions built for modern agriculture
            </p>
          </div>

          <div className={styles.featureGrid}>
            <div className={styles.featureCard}>
              <div className={styles.featureIconWrap}>
                <span className={styles.featureIcon}>🔬</span>
              </div>
              <h3 className={styles.featureTitle}>ChloroSense AI</h3>
              <p className={styles.featureDescription}>
                Real-time plant health monitoring using multi-sensor data and electrochemical signals
              </p>
              <button className={styles.featureButton} onClick={handleExploreModel}>
                Try Model →
              </button>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconWrap}>
                <span className={styles.featureIcon}>🌾</span>
              </div>
              <h3 className={styles.featureTitle}>AgroNova Pro</h3>
              <p className={styles.featureDescription}>
                Seasonal behavior analysis and intercropping optimization for maximum yield
              </p>
              <button className={styles.featureButton} onClick={handleExploreAgroNova}>
                Try Model →
              </button>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconWrap}>
                <span className={styles.featureIcon}>📊</span>
              </div>
              <h3 className={styles.featureTitle}>Predictive Analytics</h3>
              <p className={styles.featureDescription}>
                Forecast crop performance and identify optimal planting strategies
              </p>
              <button className={styles.featureButton} onClick={() => navigate('/solutions')}>
                Learn More →
              </button>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconWrap}>
                <span className={styles.featureIcon}>🤖</span>
              </div>
              <h3 className={styles.featureTitle}>AI Recommendations</h3>
              <p className={styles.featureDescription}>
                Personalized actionable insights for irrigation, fertilization, and pest control
              </p>
              <button className={styles.featureButton} onClick={() => navigate('/solutions')}>
                Learn More →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Advanced Technology Section */}
      <section className={styles.technologySection} id="solutions">
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Technology</span>
            <h2 className={styles.sectionTitle}>Advanced Technology</h2>
            <p className={styles.sectionSubtitle}>
              Our AI models combine sensor data, machine learning, and agricultural expertise
            </p>
          </div>

          <div className={styles.tabsContainer}>
            <div className={styles.tabButtons}>
              <button
                className={`${styles.tabButton} ${activeTab === 'chlorosense' ? styles.activeTab : ''}`}
                onClick={() => setActiveTab('chlorosense')}
              >
                ChloroSense AI
              </button>
              <button
                className={`${styles.tabButton} ${activeTab === 'agronova' ? styles.activeTab : ''}`}
                onClick={() => setActiveTab('agronova')}
              >
                AgroNova Pro
              </button>
            </div>

            <div className={styles.tabContent}>
              {activeTab === 'chlorosense' && (
                <div className={styles.tabPanel}>
                  <div className={styles.techContent}>
                    <div className={styles.techInfo}>
                      <h3 className={styles.techTitle}>Plant Health Prediction System</h3>
                      <p className={styles.techDescription}>
                        ChloroSense AI analyzes 11 critical parameters including soil moisture,
                        nutrient levels, chlorophyll content, and electrochemical signals to
                        predict plant health with 99% accuracy.
                      </p>
                      <div className={styles.techFeatures}>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>📊</span>
                          <span>11 Sensor Parameters</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>⚡</span>
                          <span>Real-time Monitoring</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>🎯</span>
                          <span>Actionable Recommendations</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>📈</span>
                          <span>Health Score (0–100)</span>
                        </div>
                      </div>
                      <div className={styles.techButtons}>
                        <button className={styles.primaryButton} onClick={handleExploreModel}>
                          Try ChloroSense Model
                        </button>
                        <button className={styles.secondaryButton} onClick={() => navigate('/solutions?model=chlorosense')}>
                          View API Documentation
                        </button>
                      </div>
                    </div>
                    <div className={styles.techVisual}>
                      <div className={styles.visualCard}>
                        <h4>Parameters Monitored</h4>
                        <ul className={styles.parameterList}>
                          <li>Soil Moisture &amp; Temperature</li>
                          <li>NPK Nutrient Levels</li>
                          <li>Chlorophyll Content</li>
                          <li>Electrochemical Signals</li>
                          <li>Light Intensity &amp; pH</li>
                          <li>Ambient Conditions</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'agronova' && (
                <div className={styles.tabPanel}>
                  <div className={styles.techContent}>
                    <div className={styles.techInfo}>
                      <h3 className={styles.techTitle}>Seasonal &amp; Intercropping Predictor</h3>
                      <p className={styles.techDescription}>
                        AgroNova Pro analyzes soil seasonal behavior and predicts optimal
                        intercropping combinations to maximize yield, reduce resource usage,
                        and improve soil health.
                      </p>
                      <div className={styles.techFeatures}>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>📅</span>
                          <span>Seasonal Analysis</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>🌱</span>
                          <span>Intercropping Optimization</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>💧</span>
                          <span>Water Requirement Prediction</span>
                        </div>
                        <div className={styles.techFeature}>
                          <span className={styles.featureIcon}>📉</span>
                          <span>Risk Assessment</span>
                        </div>
                      </div>
                      <div className={styles.techButtons}>
                        <button className={styles.primaryButton} onClick={handleExploreAgroNova}>
                          Try AgroNova Model
                        </button>
                        <button className={styles.secondaryButton} onClick={() => navigate('/solutions?model=agronova')}>
                          View Crop Database
                        </button>
                      </div>
                    </div>
                    <div className={styles.techVisual}>
                      <div className={styles.visualCard}>
                        <h4>Key Features</h4>
                        <ul className={styles.parameterList}>
                          <li>Soil Seasonality Patterns</li>
                          <li>Crop Compatibility Analysis</li>
                          <li>Yield Prediction Models</li>
                          <li>Resource Optimization</li>
                          <li>Climate Adaptation</li>
                          <li>Pest &amp; Disease Forecast</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className={styles.howItWorks}>
        <div className={styles.sectionContainer}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Process</span>
            <h2 className={styles.sectionTitle}>How It Works</h2>
            <p className={styles.sectionSubtitle}>
              Three steps to transform your agricultural operations
            </p>
          </div>
          <div className={styles.stepsContainer}>
            <div className={styles.step}>
              <div className={styles.stepNumber}>01</div>
              <h3 className={styles.stepTitle}>Input Parameters</h3>
              <p className={styles.stepDescription}>
                Enter soil, crop, and environmental data through our intuitive interface
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>02</div>
              <h3 className={styles.stepTitle}>AI Analysis</h3>
              <p className={styles.stepDescription}>
                Our models process data using advanced machine learning algorithms
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>03</div>
              <h3 className={styles.stepTitle}>Get Insights</h3>
              <p className={styles.stepDescription}>
                Receive actionable recommendations and predictions for optimal results
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer} id="contact">
        <div className={styles.footerContainer}>
          <div className={styles.footerContent}>
            <div className={styles.footerSection}>
              <div className={styles.logo}>
                <img src={logo_image} alt="Biophotic Logo" className={styles.logoImageSmall} />
                <span className={styles.logoText}>Biophotic</span>
              </div>
              <p className={styles.footerDescription}>
                Advanced AI solutions for sustainable agriculture and smart farming
              </p>
            </div>

            <div className={styles.footerSection}>
              <h4 className={styles.footerHeading}>Models</h4>
              <ul className={styles.footerLinks}>
                <li><a href="/solutions?model=chlorosense">ChloroSense AI</a></li>
                <li><a href="/solutions?model=agronova">AgroNova Pro</a></li>
                <li><a href="/solutions">All Solutions</a></li>
                <li><a href="/api-docs">API Documentation</a></li>
              </ul>
            </div>

            <div className={styles.footerSection}>
              <h4 className={styles.footerHeading}>Company</h4>
              <ul className={styles.footerLinks}>
                <li><a href="#home">Home</a></li>
                <li><a href="#features">Features</a></li>
                <li><a href="#solutions">Solutions</a></li>
                <li><a href="#contact">Contact</a></li>
              </ul>
            </div>

            <div className={styles.footerSection}>
              <h4 className={styles.footerHeading}>Contact</h4>
              <ul className={styles.footerLinks}>
                <li>info@biophotic.com</li>
                <li>+91 9699499933</li>
                <li>Thane, Maharashtra — 400607</li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <p>&copy; 2026 Biophotic AI Technologies. All rights reserved.</p>
            <div className={styles.legalLinks}>
              <a href="/privacy">Privacy Policy</a>
              <a href="/terms">Terms of Service</a>
              <a href="/cookies">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;