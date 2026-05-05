import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styles from './Solutions.module.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import logo_image from '../../assets/biophotic_logo_main.png';

const Solutions = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [activeModel, setActiveModel] = useState('chlorosense');
    const [inputData, setInputData] = useState({});
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const reportRef = useRef(null);
    
    // AgroNova specific states - MOVED TO TOP LEVEL
    const [districts, setDistricts] = useState([]);
    const [talukas, setTalukas] = useState([]);
    const [crops, setCrops] = useState([]);
    const [selectedDistrict, setSelectedDistrict] = useState('');
    const [selectedTaluka, setSelectedTaluka] = useState('');
    const [cropHistory, setCropHistory] = useState([]);
    const [locationData, setLocationData] = useState(null);

    // Initialize with sample data
    useEffect(() => {
        const modelParam = searchParams.get('model');
        if (modelParam && ['chlorosense', 'agronova'].includes(modelParam)) {
            setActiveModel(modelParam);
        }

        // Set initial sample data
        setInputData(getSampleData());
    }, [searchParams]);

    // Fetch districts and crops when AgroNova is active
    useEffect(() => {
        if (activeModel === 'agronova') {
            fetchDistricts();
            fetchCrops();
        }
    }, [activeModel]);

    const fetchDistricts = async () => {
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/agronova/districts`);
            const data = await response.json();
            if (data.districts) {
                setDistricts(data.districts);
            }
        } catch (error) {
            console.error('Error fetching districts:', error);
        }
    };

    const fetchCrops = async () => {
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/agronova/crops`);
            const data = await response.json();
            if (data.crops) {
                setCrops(data.crops);
            }
        } catch (error) {
            console.error('Error fetching crops:', error);
        }
    };

    const handleDistrictChange = async (district) => {
        setSelectedDistrict(district);
        setSelectedTaluka('');
        setLocationData(null);
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/agronova/talukas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ district })
            });
            const data = await response.json();
            if (data.talukas) {
                setTalukas(data.talukas);
            }
        } catch (error) {
            console.error('Error fetching talukas:', error);
        }
    };

    const handleTalukaChange = async (taluka) => {
        setSelectedTaluka(taluka);
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/agronova/location-data`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    district: selectedDistrict,
                    taluka: taluka
                })
            });
            const data = await response.json();
            if (data.rainfall) {
                setLocationData(data);
            }
        } catch (error) {
            console.error('Error fetching location data:', error);
        }
    };

    const addCropHistory = () => {
        setCropHistory([...cropHistory, { name: '', season: '', yield: '' }]);
    };

    const updateCropHistory = (index, field, value) => {
        const updated = [...cropHistory];
        updated[index][field] = value;
        setCropHistory(updated);
    };

    const removeCropHistory = (index) => {
        const updated = [...cropHistory];
        updated.splice(index, 1);
        setCropHistory(updated);
    };

    const getSampleData = () => {
        return {
            soil_moisture: 28.0,
            ambient_temperature: 25.0,
            soil_temperature: 22.0,
            humidity: 65.0,
            light_intensity: 35000.0,
            soil_ph: 6.5,
            nitrogen_level: 35.0,
            phosphorus_level: 20.0,
            potassium_level: 45.0,
            chlorophyll_content: 42.0,
            electrochemical_signal: 0.3
        };
    };

    const handleInputChange = (field, value) => {
    setInputData(prev => ({
        ...prev,
        [field]: typeof value === 'boolean'
            ? value
            : field === 'future_plan' || field === 'budget'
                ? value
                : (parseFloat(value) || 0)
    }));
};

    const handlePredict = async () => {
        if (activeModel === 'chlorosense') {
            setLoading(true);
            try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/predict`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        Soil_Moisture: inputData.soil_moisture,
                        Ambient_Temperature: inputData.ambient_temperature,
                        Soil_Temperature: inputData.soil_temperature,
                        Humidity: inputData.humidity,
                        Light_Intensity: inputData.light_intensity,
                        Soil_pH: inputData.soil_ph,
                        Nitrogen_Level: inputData.nitrogen_level,
                        Phosphorus_Level: inputData.phosphorus_level,
                        Potassium_Level: inputData.potassium_level,
                        Chlorophyll_Content: inputData.chlorophyll_content,
                        Electrochemical_Signal: inputData.electrochemical_signal
                    })
                });

                const data = await response.json();
                if (data.error) throw new Error(data.error);

                setPrediction(data);
            } catch (error) {
                console.error('Prediction error:', error);
                alert('Error making prediction. Please try again.');
            } finally {
                setLoading(false);
            }
        } else {
            // AgroNova Pro Analysis
            setLoading(true);
            try {
                // Prepare data for AgroNova
                const agroNovaData = {
                    district: selectedDistrict,
                    taluka: selectedTaluka,
                    crop_history: cropHistory.filter(crop => crop.name && crop.season),
                    future_plan: inputData.future_plan || '',
                    resources: {
                        irrigation: inputData.has_irrigation || false,
                        organic_manure: inputData.has_organic || false,
                        budget: inputData.budget || 'medium'
                    }
                };

                // Validate required fields
                if (!agroNovaData.district || !agroNovaData.taluka) {
                    alert('Please select district and taluka');
                    setLoading(false);
                    return;
                }

                console.log('Sending AgroNova data:', agroNovaData);

                // Call AgroNova API
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/agronova/analyze`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(agroNovaData)
                });

                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('Server error:', errorText);
                    throw new Error(`Server error: ${response.status} ${response.statusText}`);
                }

                const data = await response.json();
                console.log('AgroNova response:', data);
                
                if (data.error) throw new Error(data.error);

                // Format the response for display
                const formattedPrediction = {
                    prediction: data.soil_health?.degradation_level || 'Analysis Complete',
                    confidence: 95,
                    recommendations: data.intercrop_recommendations?.map(rec => 
                        `${rec.primary_crop} + ${rec.intercrop}: ${rec.benefits} (Profit: ₹${rec.profit_increase?.toLocaleString()}/ha)`
                    ) || ['No specific recommendations available'],
                    yield_prediction: data.profit_analysis?.max_profit 
                        ? `Expected profit: ₹${data.profit_analysis.max_profit?.toLocaleString()}/ha` 
                        : 'Profit analysis not available',
                    water_requirement: data.location?.current_season === 'Kharif' ? '25-30 liters/sq.m' : '20-25 liters/sq.m',
                    risk_level: data.soil_health?.degradation_level === 'Critical' ? 'High' : 
                               data.soil_health?.degradation_level === 'Warning' ? 'Medium' : 'Low',
                    full_analysis: data,
                    soil_health: data.soil_health,
                    intercrop_recommendations: data.intercrop_recommendations,
                    profit_analysis: data.profit_analysis,
                    alerts: data.alerts,
                    best_option: data.best_option,
                    timestamp: data.timestamp
                };

                setPrediction(formattedPrediction);
            } catch (error) {
                console.error('AgroNova prediction error:', error);
                alert(`Error analyzing data: ${error.message}. Please check console for details.`);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleReset = () => {
        if (activeModel === 'chlorosense') {
            setInputData(getSampleData());
        } else {
            // Reset AgroNova specific states
            setSelectedDistrict('');
            setSelectedTaluka('');
            setCropHistory([]);
            setLocationData(null);
            setInputData({ future_plan: '', has_irrigation: false, has_organic: false, budget: 'medium' });
        }
        setPrediction(null);
    };

    const handleQuickFill = (type) => {
        if (activeModel === 'chlorosense') {
            if (type === 'healthy') {
                setInputData(getSampleData());
            } else if (type === 'stressed') {
                setInputData({
                    soil_moisture: 14.8,
                    ambient_temperature: 28.9,
                    soil_temperature: 21.9,
                    humidity: 55.3,
                    light_intensity: 556.2,
                    soil_ph: 5.58,
                    nitrogen_level: 10.0,
                    phosphorus_level: 45.8,
                    potassium_level: 39.1,
                    chlorophyll_content: 35.7,
                    electrochemical_signal: 0.94
                });
            }
        } else {
            // For AgroNova, fill with sample district/taluka
            setSelectedDistrict('Pune');
            setSelectedTaluka('Haveli');
            setCropHistory([
                { name: 'Soybean', season: 'Kharif 2023', yield: '25' },
                { name: 'Wheat', season: 'Rabi 2023-24', yield: '30' }
            ]);
            setInputData(prev => ({
                ...prev,
                future_plan: 'Cotton for next Kharif season',
                has_irrigation: true,
                has_organic: false,
                budget: 'medium'
            }));
        }
    };

    const renderChloroSenseInputs = () => (
        <div className={styles.inputSection}>
            <h3 className={styles.inputTitle}>Plant Health Parameters</h3>
            <div className={styles.inputGrid}>
                {Object.entries({
                    soil_moisture: { label: 'Soil Moisture', unit: '%', min: 0, max: 100 },
                    ambient_temperature: { label: 'Temperature', unit: '°C', min: -10, max: 50 },
                    soil_temperature: { label: 'Soil Temperature', unit: '°C', min: -5, max: 40 },
                    humidity: { label: 'Humidity', unit: '%', min: 0, max: 100 },
                    light_intensity: { label: 'Light Intensity', unit: 'lux', min: 0, max: 100000 },
                    soil_ph: { label: 'Soil pH', unit: 'pH', min: 0, max: 14 },
                    nitrogen_level: { label: 'Nitrogen', unit: 'ppm', min: 0, max: 100 },
                    phosphorus_level: { label: 'Phosphorus', unit: 'ppm', min: 0, max: 100 },
                    potassium_level: { label: 'Potassium', unit: 'ppm', min: 0, max: 100 },
                    chlorophyll_content: { label: 'Chlorophyll', unit: 'SPAD', min: 0, max: 100 },
                    electrochemical_signal: { label: 'EC Signal', unit: 'mV', min: 0, max: 5 }
                }).map(([field, config]) => (
                    <div key={field} className={styles.inputGroup}>
                        <label className={styles.inputLabel}>
                            {config.label} <span className={styles.inputUnit}>({config.unit})</span>
                        </label>
                        <input
                            type="number"
                            value={inputData[field] || ''}
                            onChange={(e) => handleInputChange(field, e.target.value)}
                            min={config.min}
                            max={config.max}
                            step="0.1"
                            className={styles.numberInput}
                        />
                        <input
                            type="range"
                            value={inputData[field] || config.min}
                            onChange={(e) => handleInputChange(field, e.target.value)}
                            min={config.min}
                            max={config.max}
                            step="0.1"
                            className={styles.sliderInput}
                        />
                    </div>
                ))}
            </div>
        </div>
    );

    const renderAgroNovaInputs = () => {
        return (
            <div className={styles.inputSection}>
                <h3 className={styles.inputTitle}>Crop & Soil Analysis</h3>
                
                {/* Location Selection */}
                <div className={styles.locationSection}>
                    <h4>Select Your Location</h4>
                    <div className={styles.locationGrid}>
                        <div className={styles.inputGroup}>
                            <label className={styles.inputLabel}>District</label>
                            <select 
                                className={styles.selectInput}
                                value={selectedDistrict}
                                onChange={(e) => handleDistrictChange(e.target.value)}
                            >
                                <option value="">Select District</option>
                                {districts.map(district => (
                                    <option key={district} value={district}>{district}</option>
                                ))}
                            </select>
                        </div>
                        
                        <div className={styles.inputGroup}>
                            <label className={styles.inputLabel}>Taluka</label>
                            <select 
                                className={styles.selectInput}
                                value={selectedTaluka}
                                onChange={(e) => handleTalukaChange(e.target.value)}
                                disabled={!selectedDistrict}
                            >
                                <option value="">Select Taluka</option>
                                {talukas.map(taluka => (
                                    <option key={taluka} value={taluka}>{taluka}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    
                    {/* Location Data Display */}
                    {locationData && (
                        <div className={styles.locationData}>
                            <h5>Location Data Loaded:</h5>
                            <div className={styles.dataGrid}>
                                <div className={styles.dataItem}>
                                    <span>District:</span>
                                    <strong>{locationData.location?.district || selectedDistrict}</strong>
                                </div>
                                <div className={styles.dataItem}>
                                    <span>Taluka:</span>
                                    <strong>{locationData.location?.taluka || selectedTaluka}</strong>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                
                {/* Crop History */}
                <div className={styles.cropHistorySection}>
                    <h4>Crop History (Last 2-3 Seasons)</h4>
                    {cropHistory.map((crop, index) => (
                        <div key={index} className={styles.cropHistoryItem}>
                            <div className={styles.cropInputs}>
                                <div className={styles.inputGroup}>
                                    <label className={styles.inputLabel}>Crop Name</label>
                                    <select 
                                        className={styles.selectInput}
                                        value={crop.name}
                                        onChange={(e) => updateCropHistory(index, 'name', e.target.value)}
                                    >
                                        <option value="">Select Crop</option>
                                        {crops.map(cropName => (
                                            <option key={cropName} value={cropName}>{cropName}</option>
                                        ))}
                                    </select>
                                </div>
                                
                                <div className={styles.inputGroup}>
                                    <label className={styles.inputLabel}>Season</label>
                                    <select 
                                        className={styles.selectInput}
                                        value={crop.season}
                                        onChange={(e) => updateCropHistory(index, 'season', e.target.value)}
                                    >
                                        <option value="">Select Season</option>
                                        <option value="Kharif 2023">Kharif 2023</option>
                                        <option value="Rabi 2023-24">Rabi 2023-24</option>
                                        <option value="Summer 2024">Summer 2024</option>
                                        <option value="Kharif 2022">Kharif 2022</option>
                                        <option value="Rabi 2022-23">Rabi 2022-23</option>
                                    </select>
                                </div>
                                
                                <div className={styles.inputGroup}>
                                    <label className={styles.inputLabel}>Yield (quintals/ha)</label>
                                    <input
                                        type="number"
                                        className={styles.numberInput}
                                        value={crop.yield}
                                        onChange={(e) => updateCropHistory(index, 'yield', e.target.value)}
                                        placeholder="e.g., 25"
                                        min="0"
                                        step="0.1"
                                    />
                                </div>
                                
                                <button 
                                    className={styles.removeButton}
                                    onClick={() => removeCropHistory(index)}
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    ))}
                    
                    <button 
                        className={styles.addButton}
                        onClick={addCropHistory}
                    >
                        + Add Crop Season
                    </button>
                </div>
                
                {/* Future Plan */}
                <div className={styles.futurePlanSection}>
                    <h4>Future Planting Plan</h4>
                    <div className={styles.inputGroup}>
                        <label className={styles.inputLabel}>
                            What do you want to plant next?
                        </label>
                        <textarea
                            className={styles.textareaInput}
                            placeholder="e.g., I want to plant Cotton in next Kharif season with intercrop support"
                            rows={3}
                            value={inputData.future_plan || ''}
                            onChange={(e) => handleInputChange('future_plan', e.target.value)}
                        />
                    </div>
                </div>
                
                {/* Resources */}
                <div className={styles.resourcesSection}>
                    <h4>Available Resources</h4>
                    <div className={styles.resourcesGrid}>
                        <div className={styles.resourceOption}>
                            <label className={styles.checkboxLabel}>
                                <input 
                                    type="checkbox"
                                    checked={inputData.has_irrigation || false}
                                    onChange={(e) => handleInputChange('has_irrigation', e.target.checked)}
                                />
                                <span>Irrigation Available</span>
                            </label>
                        </div>
                        
                        <div className={styles.resourceOption}>
                            <label className={styles.checkboxLabel}>
                                <input 
                                    type="checkbox"
                                    checked={inputData.has_organic || false}
                                    onChange={(e) => handleInputChange('has_organic', e.target.checked)}
                                />
                                <span>Organic Manure Available</span>
                            </label>
                        </div>
                        
                        <div className={styles.inputGroup}>
                            <label className={styles.inputLabel}>Budget Level</label>
                            <select 
                                className={styles.selectInput}
                                value={inputData.budget || 'medium'}
                                onChange={(e) => handleInputChange('budget', e.target.value)}
                            >
                                <option value="low">Low Budget</option>
                                <option value="medium">Medium Budget</option>
                                <option value="high">High Budget</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    // Helper functions for PDF generation
    const getConfidenceColor = (status) => {
        switch (status) {
            case 'healthy': return 'var(--success-color)';
            case 'moderate_stress': return 'var(--warning-color)';
            case 'high_stress': return 'var(--error-color)';
            default: return 'var(--primary-color)';
        }
    };

    const getIssueRecommendation = (feature) => {
        const recommendations = {
            'Soil_Moisture': 'Increase irrigation frequency or amount',
            'Nitrogen_Level': 'Apply nitrogen-rich fertilizer',
            'Light_Intensity': 'Increase light exposure or move to brighter location',
            'Soil_pH': 'Apply lime (to raise pH) or sulfur (to lower pH)',
            'Electrochemical_Signal': 'Check for environmental stressors',
            'Chlorophyll_Content': 'Improve nutrient balance and light conditions',
            'Ambient_Temperature': 'Adjust temperature control systems',
            'Humidity': 'Modify humidity levels'
        };
        return recommendations[feature] || 'Adjust parameter to optimal range';
    };

    const formatParameterName = (param) => {
        return param.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const getParameterUnit = (param) => {
        const units = {
            'Soil_Moisture': '%',
            'Ambient_Temperature': '°C',
            'Soil_Temperature': '°C',
            'Humidity': '%',
            'Light_Intensity': 'lux',
            'Soil_pH': 'pH',
            'Nitrogen_Level': 'ppm',
            'Phosphorus_Level': 'ppm',
            'Potassium_Level': 'ppm',
            'Chlorophyll_Content': 'SPAD',
            'Electrochemical_Signal': 'mV'
        };
        return units[param] || '';
    };

    const getOptimalRange = (param) => {
        const ranges = {
            'Soil_Moisture': '20-35%',
            'Ambient_Temperature': '20-30°C',
            'Soil_Temperature': '18-25°C',
            'Humidity': '50-70%',
            'Light_Intensity': '10,000-50,000 lux',
            'Soil_pH': '6.0-7.0',
            'Nitrogen_Level': '20-50 ppm',
            'Phosphorus_Level': '10-30 ppm',
            'Potassium_Level': '30-80 ppm',
            'Chlorophyll_Content': '35-50 SPAD',
            'Electrochemical_Signal': '0.1-1.0 mV'
        };
        return ranges[param] || 'N/A';
    };

    const getParameterStatus = (param, value) => {
        const optimalRanges = {
            'Soil_Moisture': [20, 35],
            'Nitrogen_Level': [20, 50],
            'Chlorophyll_Content': [35, 50]
        };

        const range = optimalRanges[param];
        if (!range) return 'unknown';

        if (value < range[0]) return 'low';
        if (value > range[1]) return 'high';
        return 'optimal';
    };

    const getParameterStatusText = (param, value) => {
        const status = getParameterStatus(param, value);
        switch (status) {
            case 'low': return 'Below Optimal';
            case 'high': return 'Above Optimal';
            case 'optimal': return 'Optimal';
            default: return 'Unknown';
        }
    };

    const getNutrientInsight = (n, p, k) => {
        const ratio = n + p + k;
        const nPercent = (n / ratio) * 100;
        const pPercent = (p / ratio) * 100;
        const kPercent = (k / ratio) * 100;

        if (nPercent < 30) return 'Nitrogen is relatively low. Consider nitrogen supplementation.';
        if (pPercent < 20) return 'Phosphorus level could be improved for better root development.';
        if (kPercent < 30) return 'Potassium is essential for disease resistance - consider adding potash.';
        return 'Nutrient balance is well distributed.';
    };

    const getActionSteps = (prediction) => {
        const steps = [];

        // Immediate actions
        if (prediction.penalty_factors && prediction.penalty_factors.length > 0) {
            steps.push({
                title: 'Address Critical Issues',
                description: 'Focus on parameters with highest penalty scores first',
                timeline: 'Within 24-48 hours'
            });
        }

        // Nutrient management
        if (prediction.nutrient_balance) {
            const needsNutrients = prediction.nutrient_balance.nitrogen < 20 ||
                prediction.nutrient_balance.phosphorus < 10 ||
                prediction.nutrient_balance.potassium < 30;
            if (needsNutrients) {
                steps.push({
                    title: 'Nutrient Application',
                    description: 'Apply balanced fertilizer based on NPK analysis',
                    timeline: 'Within 1 week'
                });
            }
        }

        // Monitoring
        steps.push({
            title: 'Regular Monitoring',
            description: 'Track key parameters weekly to detect changes early',
            timeline: 'Ongoing'
        });

        // Follow-up assessment
        steps.push({
            title: 'Follow-up Assessment',
            description: 'Re-evaluate plant health after implementing changes',
            timeline: '2-4 weeks'
        });

        return steps;
    };

    const generateReportHTML = (prediction) => {
        return `
            <div style="max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 12px; font-family: Arial, sans-serif;">
                <!-- Header -->
                <div style="text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 2px solid #e2e8f0;">
                    <h1 style="color: #2d6051; margin: 0; font-size: 28px;">ChloroSense AI Plant Health Report</h1>
                    <div style="color: #64748b; margin-top: 10px;">
                        Report ID: ${Math.random().toString(36).substr(2, 9).toUpperCase()} | 
                        Generated: ${new Date(prediction.timestamp || Date.now()).toLocaleString()}
                    </div>
                </div>

                <!-- Executive Summary -->
                <div style="background: linear-gradient(135deg, #e0f2fe 0%, #ffffff 100%); padding: 25px; border-radius: 10px; border: 1px solid #0ea5e9; margin-bottom: 30px;">
                    <h2 style="color: #2d6051; margin-top: 0;">Executive Summary</h2>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
                        <div>
                            <div style="font-size: 14px; color: #64748b; margin-bottom: 5px;">Overall Status</div>
                            <div style="display: inline-block; padding: 8px 16px; background-color: ${
                                prediction.prediction === 'Healthy' ? '#d1fae5' : 
                                prediction.prediction === 'Moderate Stress' ? '#fef3c7' : '#fee2e2'
                            }; color: ${
                                prediction.prediction === 'Healthy' ? '#065f46' : 
                                prediction.prediction === 'Moderate Stress' ? '#92400e' : '#991b1b'
                            }; border-radius: 20px; font-weight: bold;">
                                ${prediction.prediction}
                            </div>
                        </div>
                        <div>
                            <div style="font-size: 14px; color: #64748b; margin-bottom: 5px;">Health Score</div>
                            <div style="font-size: 32px; font-weight: bold; color: #2d6051;">
                                ${prediction.health_score}/100
                            </div>
                            <div style="color: #64748b; font-size: 14px;">(${prediction.health_status})</div>
                        </div>
                        <div>
                            <div style="font-size: 14px; color: #64748b; margin-bottom: 5px;">Confidence</div>
                            <div style="font-size: 24px; font-weight: bold; color: #0ea5e9;">
                                ${Math.max(
                                    prediction.ml_confidence?.healthy || 0,
                                    prediction.ml_confidence?.moderate_stress || 0,
                                    prediction.ml_confidence?.high_stress || 0
                                ).toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Health Assessment -->
                <div style="margin-bottom: 30px;">
                    <h2 style="color: #2d6051; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Health Assessment</h2>
                    
                    <!-- ML Prediction -->
                    <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
                        <div style="font-weight: bold; color: #475569; margin-bottom: 5px;">ML Model Prediction</div>
                        <div>${prediction.ml_prediction} with ${
                            Math.max(
                                prediction.ml_confidence?.healthy || 0,
                                prediction.ml_confidence?.moderate_stress || 0,
                                prediction.ml_confidence?.high_stress || 0
                            ).toFixed(1)
                        }% confidence</div>
                    </div>

                    <!-- Nutrient Balance -->
                    <div style="background: #f8fafc; padding: 15px; border-radius: 8px;">
                        <div style="font-weight: bold; color: #475569; margin-bottom: 10px;">Nutrient Balance</div>
                        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; text-align: center;">
                            <div>
                                <div style="font-size: 12px; color: #64748b;">Nitrogen (N)</div>
                                <div style="font-size: 18px; font-weight: bold; color: #2d6051;">
                                    ${prediction.nutrient_balance?.nitrogen || 0} ppm
                                </div>
                            </div>
                            <div>
                                <div style="font-size: 12px; color: #64748b;">Phosphorus (P)</div>
                                <div style="font-size: 18px; font-weight: bold; color: #2d6051;">
                                    ${prediction.nutrient_balance?.phosphorus || 0} ppm
                                </div>
                            </div>
                            <div>
                                <div style="font-size: 12px; color: #64748b;">Potassium (K)</div>
                                <div style="font-size: 18px; font-weight: bold; color: #2d6051;">
                                    ${prediction.nutrient_balance?.potassium || 0} ppm
                                </div>
                            </div>
                        </div>
                        <div style="text-align: center; margin-top: 10px; color: #0ea5e9; font-weight: bold;">
                            NPK Ratio: ${prediction.nutrient_balance?.ratio || 'N/A'}
                        </div>
                    </div>
                </div>

                <!-- Key Issues -->
                ${prediction.penalty_factors && prediction.penalty_factors.length > 0 ? `
                <div style="margin-bottom: 30px;">
                    <h2 style="color: #2d6051; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Key Issues Detected</h2>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                        ${prediction.penalty_factors.slice(0, 3).map(penalty => `
                            <div style="background: white; border: 1px solid #fee2e2; border-radius: 8px; padding: 15px;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                                    <div style="width: 8px; height: 8px; background: #ef4444; border-radius: 50%;"></div>
                                    <div style="font-size: 12px; color: #ef4444; font-weight: bold;">High Impact</div>
                                </div>
                                <div style="font-weight: bold; color: #475569; margin-bottom: 5px;">
                                    ${penalty.feature.replace(/_/g, ' ')}
                                </div>
                                <div style="font-size: 14px; color: #64748b;">
                                    Penalty: <strong>-${penalty.penalty} points</strong>
                                </div>
                                <div style="font-size: 14px; color: #0ea5e9; margin-top: 8px;">
                                    ${getIssueRecommendation(penalty.feature)}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}

                <!-- Recommendations -->
                ${prediction.recommendations && prediction.recommendations.length > 0 ? `
                <div style="margin-bottom: 30px;">
                    <h2 style="color: #2d6051; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Actionable Recommendations</h2>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px;">
                        ${prediction.recommendations.map((rec, index) => `
                            <div style="background: ${
                                rec.severity === 'Critical' ? '#fee2e2' : 
                                rec.severity === 'Warning' ? '#fef3c7' : '#e0f2fe'
                            }; border-left: 4px solid ${
                                rec.severity === 'Critical' ? '#ef4444' : 
                                rec.severity === 'Warning' ? '#f59e0b' : '#0ea5e9'
                            }; border-radius: 8px; padding: 15px;">
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                                    <span style="font-size: 12px; background: #475569; color: white; padding: 2px 8px; border-radius: 4px;">
                                        P${rec.priority || index + 1}
                                    </span>
                                    <span style="font-size: 12px; background: ${
                                        rec.severity === 'Critical' ? '#ef4444' : 
                                        rec.severity === 'Warning' ? '#f59e0b' : '#0ea5e9'
                                    }; color: white; padding: 2px 8px; border-radius: 4px;">
                                        ${rec.severity}
                                    </span>
                                </div>
                                <div style="font-weight: bold; color: #475569; margin-bottom: 5px;">
                                    ${rec.issue}
                                </div>
                                <div style="font-size: 14px; color: #64748b;">
                                    ${rec.action}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}

                <!-- Parameter Analysis -->
                ${prediction.input_features ? `
                <div style="margin-bottom: 30px;">
                    <h2 style="color: #2d6051; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Parameter Analysis</h2>
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: #f8fafc;">
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Parameter</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Value</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Optimal Range</th>
                                    <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e2e8f0;">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.entries(prediction.input_features).map(([param, value]) => `
                                    <tr style="border-bottom: 1px solid #e2e8f0;">
                                        <td style="padding: 12px; color: #475569;">${formatParameterName(param)}</td>
                                        <td style="padding: 12px; font-weight: bold; color: #2d6051;">
                                            ${value} ${getParameterUnit(param)}
                                        </td>
                                        <td style="padding: 12px; color: #64748b;">${getOptimalRange(param)}</td>
                                        <td style="padding: 12px;">
                                            <span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; background-color: ${
                                                getParameterStatus(param, value) === 'optimal' ? '#d1fae5' :
                                                getParameterStatus(param, value) === 'low' ? '#fef3c7' : '#fee2e2'
                                            }; color: ${
                                                getParameterStatus(param, value) === 'optimal' ? '#065f46' :
                                                getParameterStatus(param, value) === 'low' ? '#92400e' : '#991b1b'
                                            };">
                                                ${getParameterStatusText(param, value)}
                                            </span>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                ` : ''}

                <!-- Action Plan -->
                <div style="margin-bottom: 30px;">
                    <h2 style="color: #2d6051; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Action Plan</h2>
                    <div style="display: flex; flex-direction: column; gap: 15px;">
                        ${getActionSteps(prediction).map((step, index) => `
                            <div style="display: flex; gap: 15px; align-items: flex-start;">
                                <div style="width: 30px; height: 30px; background: #0ea5e9; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; flex-shrink: 0;">
                                    ${index + 1}
                                </div>
                                <div>
                                    <div style="font-weight: bold; color: #475569; margin-bottom: 5px;">
                                        ${step.title}
                                    </div>
                                    <div style="color: #64748b; margin-bottom: 5px;">
                                        ${step.description}
                                    </div>
                                    <div style="font-size: 14px; color: #0ea5e9;">
                                        Timeline: ${step.timeline}
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Footer -->
                <div style="text-align: center; padding-top: 30px; border-top: 2px solid #e2e8f0; color: #64748b; font-size: 14px;">
                    <div>Biophotic AI Agriculture Solutions • www.biophotic.com</div>
                    <div style="margin-top: 5px;">For questions, contact: support@biophotic.com</div>
                    <div style="margin-top: 10px; font-size: 12px;">
                        This report is generated by ChloroSense AI v1.0. Results are based on machine learning analysis and should be used as guidance only.
                    </div>
                </div>
            </div>
        `;
    };

    const handleDownloadReport = async () => {
        if (!prediction || activeModel !== 'chlorosense') return;

        try {
            setLoading(true);
            
            // Create PDF with proper formatting
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pageWidth = pdf.internal.pageSize.getWidth();
            const margin = 20;
            const contentWidth = pageWidth - (2 * margin);
            
            // Set styles
            pdf.setFont('helvetica');
            
            // Header
            pdf.setFontSize(24);
            pdf.setTextColor(45, 96, 81); // Dark green
            pdf.text('ChloroSense AI Plant Health Report', pageWidth / 2, 30, { align: 'center' });
            
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139); // Gray
            const reportId = Math.random().toString(36).substr(2, 9).toUpperCase();
            pdf.text(`Report ID: ${reportId} | Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 40, { align: 'center' });
            
            // Executive Summary
            let yPos = 55;
            
            pdf.setFontSize(16);
            pdf.setTextColor(45, 96, 81);
            pdf.text('Executive Summary', margin, yPos);
            yPos += 10;
            
            // Summary box
            pdf.setFillColor(224, 242, 254); // Light blue
            pdf.roundedRect(margin, yPos, contentWidth, 40, 3, 3, 'F');
            pdf.setDrawColor(14, 165, 233); // Blue border
            pdf.roundedRect(margin, yPos, contentWidth, 40, 3, 3, 'D');
            
            // Summary content
            pdf.setFontSize(12);
            pdf.setTextColor(45, 96, 81);
            
            // Status
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139);
            pdf.text('Overall Status', margin + 10, yPos + 10);
            pdf.setFontSize(12);
            pdf.setTextColor(45, 96, 81);
            pdf.text(prediction.prediction, margin + 10, yPos + 17);
            
            // Health Score
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139);
            pdf.text('Health Score', margin + 100, yPos + 10);
            pdf.setFontSize(18);
            pdf.setTextColor(45, 96, 81);
            pdf.text(`${prediction.health_score}/100`, margin + 100, yPos + 25);
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139);
            pdf.text(`(${prediction.health_status})`, margin + 100, yPos + 32);
            
            // Confidence
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139);
            pdf.text('Model Confidence', margin + 200, yPos + 10);
            pdf.setFontSize(18);
            pdf.setTextColor(14, 165, 233);
            const confidence = Math.max(
                prediction.ml_confidence?.healthy || 0,
                prediction.ml_confidence?.moderate_stress || 0,
                prediction.ml_confidence?.high_stress || 0
            ).toFixed(1);
            pdf.text(`${confidence}%`, margin + 200, yPos + 25);
            
            yPos += 50;
            
            // ML Prediction
            pdf.setFontSize(14);
            pdf.setTextColor(45, 96, 81);
            pdf.text('ML Model Prediction', margin, yPos);
            yPos += 7;
            
            pdf.setFontSize(12);
            pdf.setTextColor(71, 85, 105);
            pdf.text(`${prediction.ml_prediction} with ${confidence}% confidence`, margin, yPos);
            
            yPos += 15;
            
            // Nutrient Balance
            pdf.setFontSize(14);
            pdf.setTextColor(45, 96, 81);
            pdf.text('Nutrient Balance', margin, yPos);
            yPos += 7;
            
            if (prediction.nutrient_balance) {
                const nutrients = [
                    { label: 'Nitrogen (N)', value: `${prediction.nutrient_balance.nitrogen || 0} ppm` },
                    { label: 'Phosphorus (P)', value: `${prediction.nutrient_balance.phosphorus || 0} ppm` },
                    { label: 'Potassium (K)', value: `${prediction.nutrient_balance.potassium || 0} ppm` }
                ];
                
                nutrients.forEach((nutrient, index) => {
                    const xPos = margin + (index * (contentWidth / 3));
                    pdf.setFontSize(10);
                    pdf.setTextColor(100, 116, 139);
                    pdf.text(nutrient.label, xPos, yPos, { align: 'center' });
                    pdf.setFontSize(14);
                    pdf.setTextColor(45, 96, 81);
                    pdf.text(nutrient.value, xPos, yPos + 8, { align: 'center' });
                });
                
                yPos += 20;
                
                pdf.setFontSize(12);
                pdf.setTextColor(14, 165, 233);
                pdf.text(`NPK Ratio: ${prediction.nutrient_balance.ratio || 'N/A'}`, pageWidth / 2, yPos, { align: 'center' });
                yPos += 10;
            }
            
            // Recommendations
            if (prediction.recommendations && prediction.recommendations.length > 0) {
                pdf.addPage();
                yPos = margin;
                
                pdf.setFontSize(16);
                pdf.setTextColor(45, 96, 81);
                pdf.text('Actionable Recommendations', margin, yPos);
                yPos += 10;
                
                pdf.setFontSize(12);
                pdf.setTextColor(71, 85, 105);
                
                prediction.recommendations.forEach((rec, index) => {
                    if (yPos > 250) {
                        pdf.addPage();
                        yPos = margin;
                    }
                    
                    pdf.text(`${index + 1}. ${rec.issue}`, margin, yPos);
                    yPos += 7;
                    pdf.text(`   ${rec.action}`, margin, yPos);
                    yPos += 15;
                });
            }
            
            // Footer
            pdf.setFontSize(10);
            pdf.setTextColor(100, 116, 139);
            const pageCount = pdf.internal.getNumberOfPages();
            
            for (let i = 1; i <= pageCount; i++) {
                pdf.setPage(i);
                pdf.text('Biophotic AI Agriculture Solutions • www.biophotic.com', pageWidth / 2, 285, { align: 'center' });
                pdf.text('For questions, contact: support@biophotic.com', pageWidth / 2, 290, { align: 'center' });
            }
            
            // Save the PDF
            pdf.save(`chlorosense-report-${Date.now()}.pdf`);
            
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Error generating report. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const renderChloroSenseOutput = () => {
        if (!prediction) return null;

        return (
            <div className={styles.resultsSection} ref={reportRef}>
                <h3 className={styles.resultsTitle}>ChloroSense AI Analysis Report</h3>

                {/* Executive Summary */}
                <div className={styles.executiveSummary}>
                    <div className={styles.summaryCard}>
                        <h4>Executive Summary</h4>
                        <div className={styles.summaryContent}>
                            <div className={styles.summaryStatus}>
                                <span className={styles.summaryLabel}>Overall Status:</span>
                                <div className={`${styles.statusBadge} ${styles[prediction.prediction?.toLowerCase()]}`}>
                                    {prediction.prediction}
                                </div>
                            </div>
                            <div className={styles.summaryScore}>
                                <span className={styles.summaryLabel}>Health Score:</span>
                                <span className={styles.scoreValue}>{prediction.health_score}/100</span>
                                <span className={styles.scoreCategory}>({prediction.health_status})</span>
                            </div>
                            <div className={styles.summaryConfidence}>
                                <span className={styles.summaryLabel}>Model Confidence:</span>
                                <span className={styles.confidenceValue}>
                                    {Math.max(
                                        prediction.ml_confidence?.healthy || 0,
                                        prediction.ml_confidence?.moderate_stress || 0,
                                        prediction.ml_confidence?.high_stress || 0
                                    ).toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Health Assessment Dashboard */}
                <div className={styles.healthDashboard}>
                    <h4>Health Assessment Dashboard</h4>
                    <div className={styles.dashboardGrid}>
                        {/* Health Score Gauge */}
                        <div className={styles.gaugeCard}>
                            <h5>Health Score</h5>
                            <div className={styles.gaugeContainer}>
                                <div className={styles.gauge}>
                                    <div
                                        className={styles.gaugeFill}
                                        style={{ '--score-percent': `${prediction.health_score}%` }}
                                    ></div>
                                    <div className={styles.gaugeValue}>{prediction.health_score}</div>
                                </div>
                                <div className={styles.gaugeLabels}>
                                    <span>0</span>
                                    <span>25</span>
                                    <span>50</span>
                                    <span>75</span>
                                    <span>100</span>
                                </div>
                            </div>
                            <div className={styles.gaugeStatus}>
                                <span className={styles.statusIndicator}></span>
                                <span>{prediction.health_status}</span>
                            </div>
                        </div>

                        {/* Confidence Histogram */}
                        <div className={styles.confidenceCard}>
                            <h5>Prediction Confidence</h5>
                            <div className={styles.confidenceBars}>
                                {Object.entries(prediction.ml_confidence || {}).map(([status, value]) => (
                                    <div key={status} className={styles.confidenceBar}>
                                        <div className={styles.barLabel}>
                                            <span className={styles.barStatus}>{status.replace('_', ' ')}</span>
                                            <span className={styles.barValue}>{value}%</span>
                                        </div>
                                        <div className={styles.barContainer}>
                                            <div
                                                className={styles.barFill}
                                                style={{
                                                    width: `${value}%`,
                                                    '--bar-color': getConfidenceColor(status)
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className={styles.confidenceNote}>
                                ML Model predicted: <strong>{prediction.ml_prediction}</strong>
                            </div>
                        </div>

                        {/* Nutrient Balance */}
                        <div className={styles.nutrientCard}>
                            <h5>Nutrient Balance</h5>
                            <div className={styles.nutrientBars}>
                                <div className={styles.nutrientBar}>
                                    <div className={styles.nutrientLabel}>Nitrogen (N)</div>
                                    <div className={styles.nutrientValue}>{prediction.nutrient_balance?.nitrogen || 0} ppm</div>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{ width: `${Math.min(100, (prediction.nutrient_balance?.nitrogen || 0) / 0.5)}%` }}
                                        ></div>
                                    </div>
                                </div>
                                <div className={styles.nutrientBar}>
                                    <div className={styles.nutrientLabel}>Phosphorus (P)</div>
                                    <div className={styles.nutrientValue}>{prediction.nutrient_balance?.phosphorus || 0} ppm</div>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{ width: `${Math.min(100, (prediction.nutrient_balance?.phosphorus || 0) / 0.5)}%` }}
                                        ></div>
                                    </div>
                                </div>
                                <div className={styles.nutrientBar}>
                                    <div className={styles.nutrientLabel}>Potassium (K)</div>
                                    <div className={styles.nutrientValue}>{prediction.nutrient_balance?.potassium || 0} ppm</div>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{ width: `${Math.min(100, (prediction.nutrient_balance?.potassium || 0) / 0.5)}%` }}
                                        ></div>
                                    </div>
                                </div>
                            </div>
                            <div className={styles.nutrientRatio}>
                                NPK Ratio: <strong>{prediction.nutrient_balance?.ratio}</strong>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Key Issues & Penalties */}
                {prediction.penalty_factors && prediction.penalty_factors.length > 0 && (
                    <div className={styles.issuesSection}>
                        <h4>Key Issues Detected</h4>
                        <div className={styles.issuesGrid}>
                            {prediction.penalty_factors.slice(0, 3).map((penalty, index) => (
                                <div key={index} className={styles.issueCard}>
                                    <div className={styles.issueSeverity}>
                                        <span className={styles.severityDot}></span>
                                        <span className={styles.severityText}>High Impact</span>
                                    </div>
                                    <h6>{penalty.feature.replace('_', ' ')}</h6>
                                    <p className={styles.issueDescription}>
                                        Penalty: <strong>-{penalty.penalty} points</strong>
                                    </p>
                                    <p className={styles.issueAction}>
                                        {getIssueRecommendation(penalty.feature)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Recommendations */}
                {prediction.recommendations && prediction.recommendations.length > 0 && (
                    <div className={styles.recommendationsSection}>
                        <h4>Actionable Recommendations</h4>
                        <div className={styles.recommendationsGrid}>
                            {prediction.recommendations.map((rec, index) => (
                                <div
                                    key={index}
                                    className={`${styles.recommendationCard} ${styles[rec.severity?.toLowerCase() || 'info']}`}
                                >
                                    <div className={styles.recommendationHeader}>
                                        <div className={styles.recommendationPriority}>
                                            <span className={styles.priorityBadge}>P{rec.priority}</span>
                                            <span className={styles.severityBadge}>{rec.severity}</span>
                                        </div>
                                        <h6>{rec.issue}</h6>
                                    </div>
                                    <p className={styles.recommendationAction}>{rec.action}</p>
                                    {rec.feature && rec.feature !== 'consensus' && (
                                        <div className={styles.recommendationFeature}>
                                            <span className={styles.featureLabel}>Parameter:</span>
                                            <span className={styles.featureName}>{rec.feature.replace('_', ' ')}</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Parameter Analysis */}
                {prediction.input_features && (
                    <div className={styles.parameterAnalysis}>
                        <h4>Detailed Parameter Analysis</h4>
                        <div className={styles.parameterTable}>
                            <div className={styles.tableHeader}>
                                <div className={styles.tableCell}>Parameter</div>
                                <div className={styles.tableCell}>Current Value</div>
                                <div className={styles.tableCell}>Optimal Range</div>
                            </div>
                            {Object.entries(prediction.input_features).map(([param, value]) => (
                                <div key={param} className={styles.tableRow}>
                                    <div className={styles.tableCell}>
                                        <span className={styles.paramName}>{formatParameterName(param)}</span>
                                    </div>
                                    <div className={styles.tableCell}>
                                        <span className={styles.paramValue}>{value} {getParameterUnit(param)}</span>
                                    </div>
                                    <div className={styles.tableCell}>
                                        <span className={styles.optimalRange}>{getOptimalRange(param)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Action Plan */}
                <div className={styles.actionPlan}>
                    <h4>Recommended Action Plan</h4>
                    <div className={styles.actionSteps}>
                        {getActionSteps(prediction).map((step, index) => (
                            <div key={index} className={styles.actionStep}>
                                <div className={styles.stepNumber}>{index + 1}</div>
                                <div className={styles.stepContent}>
                                    <h6>{step.title}</h6>
                                    <p>{step.description}</p>
                                    {step.timeline && (
                                        <div className={styles.stepTimeline}>
                                            <span className={styles.timelineLabel}>Timeline:</span>
                                            <span className={styles.timelineValue}>{step.timeline}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Report Footer */}
                <div className={styles.reportFooter}>
                    <div className={styles.reportMeta}>
                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}>Report Generated:</span>
                            <span className={styles.metaValue}>
                                {new Date(prediction.timestamp || Date.now()).toLocaleString()}
                            </span>
                        </div>
                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}>Model Version:</span>
                            <span className={styles.metaValue}>ChloroSense AI v1.0</span>
                        </div>
                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}>Analysis ID:</span>
                            <span className={styles.metaValue}>
                                {Math.random().toString(36).substr(2, 9).toUpperCase()}
                            </span>
                        </div>
                    </div>
                    <button 
                        className={styles.downloadButton} 
                        onClick={handleDownloadReport}
                        disabled={loading}
                    >
                        {loading ? 'Generating PDF...' : '📥 Download Full Report'}
                    </button>
                </div>
            </div>
        );
    };

    const renderAgroNovaOutput = () => {
    if (!prediction) return null;

    const analysis = prediction.full_analysis;
    const soilHealth = prediction.soil_health;
    const intercrops = prediction.intercrop_recommendations;
    const profit = prediction.profit_analysis;

    return (
        <div className={styles.resultsSection} ref={reportRef}>
            <h3 className={styles.resultsTitle}>AgroNova Pro Analysis Report</h3>

            {/* Executive Summary */}
            <div className={styles.executiveSummary}>
                <div className={styles.summaryCard}>
                    <h4>Executive Summary</h4>
                    <div className={styles.summaryContent}>
                        <div className={styles.summaryStatus}>
                            <span className={styles.summaryLabel}>Soil Health Status:</span>
                            <div className={`${styles.statusBadge} ${
                                soilHealth?.degradation_level === 'Normal' ? styles.healthy :
                                soilHealth?.degradation_level === 'Warning' ? styles.moderate :
                                styles.high
                            }`}>
                                {soilHealth?.degradation_level || 'Normal'}
                            </div>
                        </div>
                        
                        <div className={styles.summaryScore}>
                            <span className={styles.summaryLabel}>Degradation Score:</span>
                            <span className={styles.scoreValue}>
                                {(soilHealth?.degradation_score * 100)?.toFixed(1) || 0}/100
                            </span>
                        </div>
                        
                        <div className={styles.summaryConfidence}>
                            <span className={styles.summaryLabel}>Model Confidence:</span>
                            <span className={styles.confidenceValue}>
                                {prediction.confidence || 95}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Alerts */}
            {prediction.alerts && prediction.alerts.length > 0 && (
                <div className={styles.alertsSection}>
                    <h4>⚠️ Important Alerts</h4>
                    <div className={styles.alertsGrid}>
                        {prediction.alerts.map((alert, index) => (
                            <div key={index} className={`${styles.alertCard} ${styles[alert.level]}`}>
                                <div className={styles.alertHeader}>
                                    <span className={styles.alertIcon}>⚠️</span>
                                    <span className={styles.alertTitle}>{alert.level.toUpperCase()} ALERT</span>
                                </div>
                                <p className={styles.alertMessage}>{alert.message}</p>
                                <p className={styles.alertAction}>Action: {alert.action}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Soil Health Analysis */}
            {soilHealth && (
                <div className={styles.soilHealthSection}>
                    <h4>Soil Health Analysis</h4>
                    <div className={styles.healthDashboard}>
                        <div className={styles.healthCard}>
                            <h5>Nutrient Status</h5>
                            <div className={styles.nutrientStatus}>
                                {soilHealth.predicted_nutrients && Object.entries(soilHealth.predicted_nutrients).map(([nutrient, value]) => (
                                    <div key={nutrient} className={styles.nutrientItem}>
                                        <div className={styles.nutrientLabel}>{nutrient}</div>
                                        <div className={styles.nutrientValue}>{value?.toFixed(1)} kg/ha</div>
                                        <div className={styles.progressBar}>
                                            <div 
                                                className={styles.progressFill}
                                                style={{ 
                                                    width: `${Math.min(100, (value / 500) * 100)}%`,
                                                    backgroundColor: value < 200 ? '#ef4444' : value < 300 ? '#f59e0b' : '#10b981'
                                                }}
                                            ></div>
                                        </div>
                                        <div className={styles.nutrientStatusText}>
                                            {value < 200 ? 'Low' : value < 300 ? 'Medium' : 'Good'}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                        <div className={styles.issuesCard}>
                            <h5>Soil Issues Identified</h5>
                            <ul className={styles.issuesList}>
                                {soilHealth.issues && soilHealth.issues.length > 0 ? (
                                    soilHealth.issues.map((issue, index) => (
                                        <li key={index} className={styles.issueItem}>
                                            <span className={styles.issueDot}>•</span>
                                            {issue}
                                        </li>
                                    ))
                                ) : (
                                    <li className={styles.noIssues}>No major soil issues detected</li>
                                )}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Intercrop Recommendations */}
            {intercrops && intercrops.length > 0 && (
                <div className={styles.intercropSection}>
                    <h4>Recommended Intercrop Systems</h4>
                    <div className={styles.intercropGrid}>
                        {intercrops.map((rec, index) => (
                            <div key={index} className={styles.intercropCard}>
                                <div className={styles.intercropHeader}>
                                    <span className={styles.rankBadge}>#{index + 1}</span>
                                    <span className={styles.scoreBadge}>
                                        Score: {rec.score?.toFixed(1)}/10
                                    </span>
                                </div>
                                
                                <h5 className={styles.cropCombo}>
                                    {rec.primary_crop} + {rec.intercrop}
                                </h5>
                                
                                <div className={styles.profitDisplay}>
                                    <span className={styles.profitLabel}>Expected Profit:</span>
                                    <span className={styles.profitValue}>
                                        ₹{rec.profit_increase?.toLocaleString()}/ha
                                    </span>
                                </div>
                                
                                <div className={styles.plantingPattern}>
                                    <strong>Planting Pattern:</strong> {rec.planting_pattern || 'Alternate rows'}
                                </div>
                                
                                <div className={styles.benefits}>
                                    <strong>Benefits:</strong> {rec.benefits || 'Improved soil health and yield'}
                                </div>
                                
                                {index === 0 && prediction.best_option && (
                                    <div className={styles.bestChoiceBadge}>
                                        🏆 Best Choice
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Profit Analysis */}
            {profit && (
                <div className={styles.profitSection}>
                    <h4>Profit Analysis</h4>
                    <div className={styles.profitDashboard}>
                        <div className={styles.profitCard}>
                            <h5>Expected Profit Range</h5>
                            <div className={styles.profitRange}>
                                <div className={styles.profitItem}>
                                    <span className={styles.profitLabel}>Minimum:</span>
                                    <span className={styles.profitValue}>
                                        ₹{profit.min_profit?.toLocaleString()}/ha
                                    </span>
                                </div>
                                <div className={styles.profitItem}>
                                    <span className={styles.profitLabel}>Average:</span>
                                    <span className={styles.profitValue}>
                                        ₹{profit.avg_profit?.toLocaleString()}/ha
                                    </span>
                                </div>
                                <div className={styles.profitItem}>
                                    <span className={styles.profitLabel}>Maximum:</span>
                                    <span className={styles.profitValue}>
                                        ₹{profit.max_profit?.toLocaleString()}/ha
                                    </span>
                                </div>
                            </div>
                        </div>
                        
                        <div className={styles.recommendationsCard}>
                            <h5>Soil Management Recommendations</h5>
                            <ul className={styles.recommendationsList}>
                                {soilHealth?.recommendations && soilHealth.recommendations.length > 0 ? (
                                    soilHealth.recommendations.map((rec, index) => (
                                        <li key={index} className={styles.recommendationItem}>
                                            <span className={styles.recommendationNumber}>{index + 1}.</span>
                                            {rec}
                                        </li>
                                    ))
                                ) : (
                                    <li className={styles.noRecommendations}>
                                        Maintain current soil management practices
                                    </li>
                                )}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Action Plan */}
            <div className={styles.actionPlan}>
                <h4>Recommended Action Plan</h4>
                <div className={styles.actionSteps}>
                    <div className={styles.actionStep}>
                        <div className={styles.stepNumber}>1</div>
                        <div className={styles.stepContent}>
                            <h6>Immediate Soil Correction</h6>
                            <p>Address soil issues identified in the analysis within 2-3 weeks</p>
                        </div>
                    </div>
                    
                    <div className={styles.actionStep}>
                        <div className={styles.stepNumber}>2</div>
                        <div className={styles.stepContent}>
                            <h6>Crop Selection & Planning</h6>
                            <p>Choose recommended intercrop system and prepare planting schedule</p>
                        </div>
                    </div>
                    
                    <div className={styles.actionStep}>
                        <div className={styles.stepNumber}>3</div>
                        <div className={styles.stepContent}>
                            <h6>Implementation & Monitoring</h6>
                            <p>Implement the intercrop system and monitor progress weekly</p>
                        </div>
                    </div>
                    
                    <div className={styles.actionStep}>
                        <div className={styles.stepNumber}>4</div>
                        <div className={styles.stepContent}>
                            <h6>Soil Health Check</h6>
                            <p>Conduct soil test after harvest to assess improvement</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Report Footer */}
            <div className={styles.reportFooter}>
                <div className={styles.reportMeta}>
                    <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>Report Generated:</span>
                        <span className={styles.metaValue}>
                            {new Date().toLocaleString()}
                        </span>
                    </div>
                    <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>Model Version:</span>
                        <span className={styles.metaValue}>AgroNova Pro v1.0</span>
                    </div>
                    <div className={styles.metaItem}>
                        <span className={styles.metaLabel}>Analysis ID:</span>
                        <span className={styles.metaValue}>
                            AGRO-{Math.random().toString(36).substr(2, 6).toUpperCase()}
                        </span>
                    </div>
                </div>
                <button 
                    className={styles.downloadButton} 
                    onClick={handleDownloadAgroNovaReport}
                    disabled={loading}
                >
                    {loading ? 'Generating Report...' : '📥 Download Full Report'}
                </button>
            </div>
        </div>
    );
};

// Add this function for AgroNova report download
const handleDownloadAgroNovaReport = async () => {
    if (!prediction) return;

    try {
        setLoading(true);
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        // Add report content
        pdf.setFont('helvetica');
        pdf.setFontSize(24);
        pdf.setTextColor(45, 96, 81);
        pdf.text('AgroNova Pro Soil & Crop Analysis Report', 105, 20, { align: 'center' });
        
        // Add more PDF content...
        
        pdf.save(`agronova-report-${Date.now()}.pdf`);
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Error generating report. Please try again.');
    } finally {
        setLoading(false);
    }
};

    return (
        <div className={styles.solutionsPage}>
            {/* Navigation */}
            <nav className={styles.navigation}>
                <div className={styles.navContainer}>
                    <div className={styles.logo} onClick={() => navigate('/')}>
                        <img src={logo_image} alt="Biophotic Logo" className={styles.logoImage} />
                        <span className={styles.logoText}>Biophotic</span>
                    </div>
                    <button className={styles.backButton} onClick={() => navigate('/')}>
                        ← Back to Home
                    </button>
                </div>
            </nav>

            <div className={styles.container}>
                {/* Model Selector */}
                <div className={styles.modelSelector}>
                    <h2 className={styles.pageTitle}>AI Agriculture Solutions</h2>
                    <div className={styles.modelTabs}>
                        <button
                            className={`${styles.modelTab} ${activeModel === 'chlorosense' ? styles.activeModel : ''}`}
                            onClick={() => {
                                setActiveModel('chlorosense');
                                setPrediction(null);
                            }}
                        >
                            <span className={styles.tabIcon}>🔬</span>
                            <span className={styles.tabText}>ChloroSense AI</span>
                            <span className={styles.tabDescription}>Plant Health Prediction</span>
                        </button>
                        <button
                            className={`${styles.modelTab} ${activeModel === 'agronova' ? styles.activeModel : ''}`}
                            onClick={() => {
                                setActiveModel('agronova');
                                setPrediction(null);
                            }}
                        >
                            <span className={styles.tabIcon}>🌾</span>
                            <span className={styles.tabText}>AgroNova Pro</span>
                            <span className={styles.tabDescription}>Seasonal & Intercropping</span>
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div className={styles.content}>
                    {/* Left Panel - Inputs */}
                    <div className={styles.leftPanel}>
                        {activeModel === 'chlorosense' ? renderChloroSenseInputs() : renderAgroNovaInputs()}

                        <div className={styles.controlButtons}>
                            <div className={styles.quickFillButtons}>
                                <button className={styles.quickButton} onClick={() => handleQuickFill('healthy')}>
                                    {activeModel === 'chlorosense' ? 'Healthy Sample' : 'Sample District'}
                                </button>
                                <button className={styles.quickButton} onClick={() => handleQuickFill('stressed')}>
                                    {activeModel === 'chlorosense' ? 'Stressed Sample' : 'Clear Data'}
                                </button>
                            </div>

                            <div className={styles.actionButtons}>
                                <button
                                    className={styles.predictButton}
                                    onClick={handlePredict}
                                    disabled={loading}
                                >
                                    {loading ? 'Analyzing...' : 'Analyze'}
                                </button>
                                <button className={styles.resetButton} onClick={handleReset}>
                                    Reset
                                </button>
                            </div>
                        </div>

                        <div className={styles.modelInfo}>
                            <h4>About {activeModel === 'chlorosense' ? 'ChloroSense AI' : 'AgroNova Pro'}</h4>
                            <p>
                                {activeModel === 'chlorosense'
                                    ? 'Advanced plant health monitoring using 11 sensor parameters and machine learning to predict health status with 99% accuracy.'
                                    : 'Intelligent crop optimization system analyzing seasonal patterns, soil behavior, and intercropping compatibility for maximum yield.'}
                            </p>
                        </div>
                    </div>

                    {/* Right Panel - Results */}
                    <div className={styles.rightPanel}>
                        {loading ? (
                            <div className={styles.loadingState}>
                                <div className={styles.spinner}></div>
                                <p>Analyzing data with {activeModel === 'chlorosense' ? 'ChloroSense AI' : 'AgroNova Pro'}...</p>
                            </div>
                        ) : prediction ? (
                            activeModel === 'chlorosense' ? renderChloroSenseOutput() : renderAgroNovaOutput()
                        ) : (
                            <div className={styles.emptyState}>
                                <div className={styles.emptyIcon}>
                                    {activeModel === 'chlorosense' ? '🔬' : '🌾'}
                                </div>
                                <h3>Ready for Analysis</h3>
                                <p>Enter your parameters and click "Analyze" to get predictions</p>
                                <p className={styles.tip}>Tip: Use "Sample" buttons to quickly test the model</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Solutions;