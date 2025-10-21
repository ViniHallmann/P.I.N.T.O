import { Renderer } from './renderer.js';
import { NoiseGenerator } from './noise-generator.js';

async function main() {
    const canvas            = document.getElementById("gl-canvas");
    const controlsContainer = document.getElementById('controls');
    const controlsToggle    = document.getElementById('controls-toggle');
    const controlsPanel     = document.getElementById('controls');
    const controlsClose     = document.getElementById('controls-close');
    const seedDisplay       = document.getElementById('seed-value');
    const renderer          = new Renderer(canvas);
    const noiseGenerator    = new NoiseGenerator(512, 512);

    let isMouseOverUI = false;
    let noiseUpdateTimeout = null;
    let voronoiTexture = null;
    let cloudTexture = null;

    const noiseParams = {
        scale: 4.5,
        octaves: 16,
        persistence: .5,
        lacunarity: 3.0,
        noiseZoom: 1.0,
    };

    const cloudParams = {
        cloudScale: 2.0,
        cloudSpeed: 0.1,
        cloudThreshold: 0.65,
        cloudShadowIntensity: 0.8,
        cloudWarpIntensity: 0.2,
        cloudWarpSpeed: 0.1,
        cloudOpacity: 10.0,
        cloudDirection: 1.0,
    };

    const shaderParams = {
        lightSpeed: 0.6,
        lightAngle: (45 * Math.PI) / 180,
        lightPitch: (30 * Math.PI) / 180,
        lightRoll: (0 * Math.PI) / 180, 
        rotationSpeed: 0.3,
        shadowIntensity: 2.,
        shadowColor: [0.35, 0.35, 0.45],
        planetRadius: 0.5,
        atmosphereThickness: 0.05,
        waterSpecularIntensity: 0.8,
        glowIntensity: 0.5,
        glowSize: 50.0,
    };
    const noiseData = noiseGenerator.generate(noiseParams);

    function updateSeedDisplay() {
        const seed = noiseGenerator.getSeed();
        seedDisplay.textContent = seed;
    }
    updateSeedDisplay();

    function updateNoise(seed=null) {
        noiseData.set(noiseGenerator.generate(noiseParams, seed));
        updateSeedDisplay();
    }
    
    function setupControlListener(controlName, paramsObject) {
        if (!controls[controlName] || !controls[controlName].slider) { return; }
        
        const { slider, valueLabel } = controls[controlName];

        slider.addEventListener('input', (event) => {
            let value = parseFloat(event.target.value);

            if (controlName === 'lightAngle' || controlName === 'lightRoll' || controlName === 'lightPitch') {
                paramsObject[controlName] = (value * Math.PI) / 180.0;
                valueLabel.textContent = value.toFixed(0) + '°';
            } else if (controlName === 'shadowColorR' || controlName === 'shadowColorG' || controlName === 'shadowColorB') {
                updateShadowColor();
            } else if (controlName === 'noiseResolution') { 
                clearTimeout(noiseUpdateTimeout);
                noiseUpdateTimeout = setTimeout(() => {
                    noiseGenerator.setWidth(value);
                    noiseGenerator.setHeight(value);
                    updateNoise();
                }, 800);
            } else {
                paramsObject[controlName] = value;
            }

            if (paramsObject === noiseParams && controlName !== 'noiseResolution') {
                clearTimeout(noiseUpdateTimeout);
                noiseUpdateTimeout = setTimeout(() => {
                    updateNoise();
                }, 500);
            }
        });
    }

    const controls = {
        octaves:          { slider: document.getElementById('octaves'), valueLabel: document.getElementById('octaves-value') },
        scale:            { slider: document.getElementById('scale'), valueLabel: document.getElementById('scale-value') },
        persistence:      { slider: document.getElementById('persistence'), valueLabel: document.getElementById('persistence-value') },
        lacunarity:       { slider: document.getElementById('lacunarity'), valueLabel: document.getElementById('lacunarity-value') },
        noiseZoom:        { slider: document.getElementById('noise-zoom'), valueLabel: document.getElementById('noise-zoom-value') },
        lightSpeed:       { slider: document.getElementById('light-speed'), valueLabel: document.getElementById('light-speed-value') },
        lightAngle:       { slider: document.getElementById('light-angle'), valueLabel: document.getElementById('light-angle-value') },
        lightPitch:       { slider: document.getElementById('light-pitch'), valueLabel: document.getElementById('light-pitch-value') },
        lightRoll:        { slider: document.getElementById('light-roll'), valueLabel: document.getElementById('light-roll-value') },
        rotationSpeed:    { slider: document.getElementById('rotation-speed'), valueLabel: document.getElementById('rotation-speed-value') },
        shadowIntensity:  { slider: document.getElementById('shadow-intensity'), valueLabel: document.getElementById('shadow-intensity-value') },
        shadowColorR:     { slider: document.getElementById('shadow-color-r'), valueLabel: document.getElementById('shadow-color-r-value') },
        shadowColorG:     { slider: document.getElementById('shadow-color-g'), valueLabel: document.getElementById('shadow-color-g-value') },
        shadowColorB:     { slider: document.getElementById('shadow-color-b'), valueLabel: document.getElementById('shadow-color-b-value') },
        noiseResolution:    { slider: document.getElementById('noise-resolution'), valueLabel: document.getElementById('noise-resolution-value') },
        planetRadius:       { slider: document.getElementById('planet-radius'), valueLabel: document.getElementById('planet-radius-value') },
        atmosphereThickness: { slider: document.getElementById('atmosphere-thickness'), valueLabel: document.getElementById('atmosphere-thickness-value') },
        waterSpecularIntensity: { slider: document.getElementById('water-specular'), valueLabel: document.getElementById('water-specular-value') },
        glowIntensity:          { slider: document.getElementById('glow-intensity'), valueLabel: document.getElementById('glow-intensity-value') },
        glowSize:               { slider: document.getElementById('glow-size'), valueLabel: document.getElementById('glow-size-value') },
        cloudScale:             { slider: document.getElementById('cloud-scale'), valueLabel: document.getElementById('cloud-scale-value') },
        cloudSpeed:             { slider: document.getElementById('cloud-speed'), valueLabel: document.getElementById('cloud-speed-value') },
        cloudThreshold:         { slider: document.getElementById('cloud-threshold'), valueLabel: document.getElementById('cloud-threshold-value') },
        cloudShadowIntensity:   { slider: document.getElementById('cloud-shadow-intensity'), valueLabel: document.getElementById('cloud-shadow-intensity-value') },
        cloudWarpIntensity:     { slider: document.getElementById('cloud-warp-intensity'), valueLabel: document.getElementById('cloud-warp-intensity-value') },
        cloudWarpSpeed:         { slider: document.getElementById('cloud-warp-speed'), valueLabel: document.getElementById('cloud-warp-speed-value') },
        cloudOpacity:           { slider: document.getElementById('cloud-opacity'), valueLabel: document.getElementById('cloud-opacity-value') },
        cloudDirection:         { slider: document.getElementById('cloud-direction'), valueLabel: document.getElementById('cloud-direction-value') },
    }

    setupControlListener('octaves', noiseParams);
    setupControlListener('scale', noiseParams);
    setupControlListener('persistence', noiseParams);
    setupControlListener('lacunarity', noiseParams);
    setupControlListener('noiseZoom', noiseParams);
    setupControlListener('lightSpeed', shaderParams);
    setupControlListener('lightAngle', shaderParams);
    setupControlListener('lightPitch', shaderParams);
    setupControlListener('lightRoll', shaderParams);
    setupControlListener('rotationSpeed', shaderParams);
    setupControlListener('shadowIntensity', shaderParams);
    setupControlListener('noiseResolution', noiseParams);
    setupControlListener('shadowColorR', shaderParams);
    setupControlListener('shadowColorG', shaderParams);
    setupControlListener('shadowColorB', shaderParams);
    setupControlListener('planetRadius', shaderParams);
    setupControlListener('atmosphereThickness', shaderParams);
    setupControlListener('waterSpecularIntensity', shaderParams);
    setupControlListener('glowIntensity', shaderParams);
    setupControlListener('glowSize', shaderParams);
    setupControlListener('cloudScale', cloudParams);
    setupControlListener('cloudSpeed', cloudParams);
    setupControlListener('cloudThreshold', cloudParams);
    setupControlListener('cloudShadowIntensity', cloudParams);
    setupControlListener('cloudWarpIntensity', cloudParams);
    setupControlListener('cloudWarpSpeed', cloudParams);
    setupControlListener('cloudOpacity', cloudParams);
    setupControlListener('cloudDirection', cloudParams);

    
    function updateShadowColor() {
        shaderParams.shadowColor = [
            parseFloat(controls.shadowColorR.slider.value),
            parseFloat(controls.shadowColorG.slider.value),
            parseFloat(controls.shadowColorB.slider.value)
        ];
        controls.shadowColorR.valueLabel.textContent = shaderParams.shadowColor[0].toFixed(2);
        controls.shadowColorG.valueLabel.textContent = shaderParams.shadowColor[1].toFixed(2);
        controls.shadowColorB.valueLabel.textContent = shaderParams.shadowColor[2].toFixed(2);
    }

    function resizeCanvas() {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
        renderer.setResolution(canvas.width, canvas.height);
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    controlsToggle.addEventListener('click', () => {
      controlsPanel.classList.add('controls-visible');
      controlsToggle.style.display = 'none';
    });

    controlsClose.addEventListener('click', () => {
      controlsPanel.classList.remove('controls-visible');
      controlsToggle.style.display = 'flex';
    });

    document.addEventListener('click', (e) => {
      if (!controlsPanel.contains(e.target) && !controlsToggle.contains(e.target) && controlsPanel.classList.contains('controls-visible')) {
        controlsPanel.classList.remove('controls-visible');
        controlsToggle.style.display = 'flex';
      }
    });

    controlsContainer.addEventListener('mouseenter', () => {
        isMouseOverUI = true;
    });

    controlsContainer.addEventListener('mouseleave', () => {
        isMouseOverUI = false;
    });

    async function loadTexture(url) {
        return new Promise((resolve) => {
            const texture = renderer.gl.createTexture();
            const image = new Image();
            image.onload = () => {
                renderer.gl.bindTexture(renderer.gl.TEXTURE_2D, texture);
                renderer.gl.texImage2D(renderer.gl.TEXTURE_2D, 0, renderer.gl.RGBA, renderer.gl.RGBA, renderer.gl.UNSIGNED_BYTE, image);
                renderer.gl.texParameteri(renderer.gl.TEXTURE_2D, renderer.gl.TEXTURE_WRAP_S, renderer.gl.REPEAT);
                renderer.gl.texParameteri(renderer.gl.TEXTURE_2D, renderer.gl.TEXTURE_WRAP_T, renderer.gl.REPEAT);
                renderer.gl.texParameteri(renderer.gl.TEXTURE_2D, renderer.gl.TEXTURE_MIN_FILTER, renderer.gl.LINEAR);
                renderer.gl.texParameteri(renderer.gl.TEXTURE_2D, renderer.gl.TEXTURE_MAG_FILTER, renderer.gl.LINEAR);
                renderer.gl.generateMipmap(renderer.gl.TEXTURE_2D);
                resolve(texture);
            };
            image.src = url;
        });
    }

    try {
        voronoiTexture = await loadTexture('assets/voronoi1.png');
        console.log("Voronoi texture loaded successfully");
        cloudTexture = await loadTexture('assets/cloud2.png');
        console.log("Cloud texture loaded successfully");
    } catch (error) {
        console.error("Failed to load voronoi texture:", error);
        voronoiTexture = renderer.gl.createTexture();
        renderer.gl.bindTexture(renderer.gl.TEXTURE_2D, voronoiTexture);
        renderer.gl.texImage2D(renderer.gl.TEXTURE_2D, 0, renderer.gl.RGBA, 1, 1, 0, renderer.gl.RGBA, renderer.gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    }

    function animate() {
        renderer.clearScreen();
        renderer.render(noiseData, shaderParams, cloudParams, noiseGenerator.width, noiseGenerator.height, voronoiTexture, cloudTexture, 0);
        //renderer.render(noiseData, shaderParams, cloudParams, noiseGenerator.width, noiseGenerator.height, voronoiTexture, cloudTexture, 2);
        renderer.render(noiseData, shaderParams, cloudParams, noiseGenerator.width, noiseGenerator.height, voronoiTexture, cloudTexture, 1);
        requestAnimationFrame(animate);
    }

    animate();
}

main();