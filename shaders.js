const glsl = x => x;

export const vertexShaderSource = glsl`#version 300 es
    in vec2 a_position;
    out vec2 v_texCoord;

    void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        v_texCoord = a_position * 0.5 + 0.5;
    }
`;

export const fragmentShaderSource = glsl`#version 300 es
    uniform int u_renderPass;
    precision highp float;

    in vec2 v_texCoord;
    out vec4 outColor;
    
    uniform float u_time;
    uniform vec2 u_resolution;

    uniform sampler2D u_noiseTexture;
    uniform sampler2D u_waterTexture;
    uniform sampler2D u_cloudTexture;

    uniform float u_cloudScale;
    uniform float u_cloudSpeed;
    uniform float u_cloudThreshold;
    uniform float u_cloudShadowIntensity;
    uniform float u_cloudWarpIntensity;
    uniform float u_cloudWarpSpeed;
    uniform float u_cloudOpacity;
    uniform float u_cloudDirection;

    uniform float u_lightSpeed;
    uniform float u_lightAngle;
    uniform float u_lightPitch;
    uniform float u_rotationSpeed;
    uniform float u_shadowIntensity;
    uniform vec3 u_shadowColor;

    uniform float u_planetRadius;
    uniform float u_atmosphereThickness;
    
    uniform float u_waterSpecularIntensity;
    
    uniform float u_glowIntensity;
    uniform float u_glowSize;

    mat3 rotationMatrix(float angle, int axis) {
        float c = cos(angle);
        float s = sin(angle);
        
        if (axis == 0) {
            return mat3(
                1.0, 0.0, 0.0,
                0.0, c, -s,
                0.0, s, c
            );
        } else if (axis == 1) {
            return mat3(
                c, 0.0, s,
                0.0, 1.0, 0.0,
                -s, 0.0, c
            );
        } else {
            return mat3(
                c, -s, 0.0,
                s, c, 0.0,
                0.0, 0.0, 1.0
            );
        }
    }

    vec3 calculateLightDirection(float yaw, float pitch) {
        vec3 baseDir = vec3(0.0, 0.0, 1.0);
        return normalize(rotationMatrix(yaw, 1) * rotationMatrix(pitch, 0) * baseDir);
    }

    vec3 lambertianDiffuse(vec3 normal, vec3 lightDir, vec3 baseColor) {
        float lightPower = max(dot(normal, lightDir), 0.0) * u_shadowIntensity + (1.0 - u_shadowIntensity);
        return mix((baseColor * u_shadowColor), baseColor, lightPower);
    }

    vec4 getColorBlue(float height) {
        return vec4(0.0, 0.0, 1.0, 1.0);
    }
    
    vec4 getColorLightBlue(float height) {
        return vec4(0.0, 0.5, 1.0, 1.0);
    }

    vec4 getColorDarkBlue(float height) {
        return vec4(0.0, 0.0, 0.5, 1.0);
    }
    
    vec4 getColorGreen(float height) {
        return vec4(0.0, 1.0, 0.0, 1.0);
    }

    vec4 getColorDarkGreen(float height) {
        return vec4(0.0, 0.5, 0.0, 1.0);
    }

    vec4 getColorBrown(float height) {
        return vec4(0.5, 0.25, 0.0, 1.0);
    }

    vec4 getColorLightBrown(float height) {
        return vec4(0.8, 0.7, 0.5, 1.0);
    }

    vec4 getColorGray(float height) {
        return vec4(0.5, 0.5, 0.5, 1.0);
    }

    vec4 getColorDarkGray(float height) {
        return vec4(0.25, 0.25, 0.25, 1.0);
    }
    
    vec4 getColorYellow(float height) {
        return vec4(1.0, 1.0, 0.0, 1.0);
    }

    vec4 getColorWhite(float height) {
        return vec4(1.0, 1.0, 1.0, 1.0);
    }

    // vec4 defineTerrainColor(float height) {
    //     if (height < 0.4) {
    //         return vec4(0.5, 0.2, 0.1, 1.0); // Bacias escuras
    //     } else if (height < 0.6) {
    //         return vec4(0.8, 0.3, 0.1, 1.0); // Planícies vermelhas
    //     } else if (height < 0.8) {
    //         return vec4(1.0, 0.5, 0.2, 1.0); // Platôs alaranjados
    //     } else {
    //         return vec4(1.0, 0.8, 0.7, 1.0); // Picos rosados (gelo)
    //     }
    // }

    vec4 defineTerrainColor(float height) {
        if (height < 0.4) {
            return vec4(0.4, 0.2, 0.6, 1.0);
        } else if (height < 0.55) {
            return vec4(0.1, 0.5, 0.4, 1.0); 
        } else if (height < 0.7) {
            return vec4(0.4, 0.8, 0.3, 1.0); 
        } else {
            return vec4(0.9, 1.0, 0.8, 1.0); 
        }
    }

    // vec4 defineTerrainColor(float height) {
    //     if (height < 0.35) {
    //         return mix(getColorDarkBlue(height), getColorBlue(height), smoothstep(0.2, 0.35, height));
    //     }
    //     else if (height < 0.4) {
    //         return mix(getColorBlue(height), getColorLightBlue(height), smoothstep(0.35, 0.4, height));
    //     }
    //     else if (height < 0.45) {
    //         return mix(getColorLightBlue(height), getColorYellow(height), smoothstep(0.4, 0.45, height));
    //     }
    //     else if (height < 0.5) {
    //         return mix(getColorYellow(height), getColorDarkGreen(height), smoothstep(0.45, 0.5, height));
    //     }
    //     else if (height < 0.6) {
    //         return mix(getColorDarkGreen(height), getColorLightBrown(height), smoothstep(0.5, 0.6, height));
    //     }
    //     else if (height < 0.65) {
    //         return mix(getColorLightBrown(height), getColorBrown(height), smoothstep(0.6, 0.65, height));
    //     }
    //     else if (height < 0.7) {
    //         return mix(getColorBrown(height), getColorGray(height), smoothstep(0.65, 0.7, height));
    //     }
    //     else if (height < 0.8) {
    //         return mix(getColorGray(height), getColorDarkGray(height), smoothstep(0.7, 0.8, height));
    //     }
    //     else if (height < 0.9) {
    //         return mix(getColorDarkGray(height), getColorWhite(height), smoothstep(0.8, 0.9, height));
    //     }
    //     else {
    //         return mix(getColorDarkGray(height), getColorWhite(height), smoothstep(0.9, 1.0, height));
    //     }
    // }

    struct SphereData {
        vec3 normal;
        vec2 uv;
        float noiseValue;
    };

    SphereData calculateSphereData(vec2 coords, vec2 center, float radius, float angle) {
        SphereData data;
        
        data.normal.x = (coords.x - center.x) / radius;
        data.normal.y = (coords.y - center.y) / radius;
        float dist = distance(coords, center) / radius;
        data.normal.z = sqrt(1.0 - dist * dist);
        
        vec3 rotatedNormal = rotationMatrix(angle, 1) * data.normal;
        
        data.uv.x = 0.5 + atan(rotatedNormal.z, rotatedNormal.x) / (2.0 * 3.14159);
        data.uv.y = 0.5 - asin(rotatedNormal.y) / 3.14159;
        
        data.noiseValue = texture(u_noiseTexture, data.uv).r;
        
        return data;
    }

    float calculateCloudShadow(vec2 uv) {
        vec2 baseCoords = vec2(
            uv.x * u_cloudScale + u_time * u_cloudSpeed * u_cloudDirection,
            uv.y * u_cloudScale
        );
        
        vec2 warpCoords = vec2(
            uv.x * u_cloudScale + u_time * u_cloudWarpSpeed * 0.5 * u_cloudDirection,
            uv.y * u_cloudScale + u_time * u_cloudWarpSpeed * 0.5 * u_cloudDirection
        );
        
        vec2 warp = (texture(u_cloudTexture, warpCoords).rg - 0.5) * u_cloudWarpIntensity;
        vec2 warpedCoords = baseCoords + warp;
        
        float cloudValue = texture(u_cloudTexture, warpedCoords).r;
        return cloudValue > u_cloudThreshold ? (1.0 - u_cloudShadowIntensity) : 1.0;
    }

    float calculateWaterSpecular(vec3 normal, vec3 lightDir) {
        vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0)); 
        vec3 halfwayDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfwayDir), 0.0), 64.0);
        return spec * u_waterSpecularIntensity;
    }

    vec3 calculateGlowColor(float glowPower, vec3 baseColor) {
        return baseColor * glowPower * u_glowIntensity;
    }

    float calculateGlowPower(vec2 coords, vec2 center, float radius, float glowSize) {
        float dist = distance(coords, center) / radius;
        float glowPower = pow(dist, glowSize);
        return glowPower;
    }

    float getCloudValue(vec2 uv) {
        vec2 baseCoords = vec2(
            uv.x * u_cloudScale + u_time * u_cloudSpeed * u_cloudDirection,
            uv.y * u_cloudScale
        );
        
        vec2 warpCoords = vec2(
            uv.x * u_cloudScale + u_time * u_cloudWarpSpeed * 0.5 * u_cloudDirection,
            uv.y * u_cloudScale + u_time * u_cloudWarpSpeed * 0.5 * u_cloudDirection
        );
        
        vec2 warp = (texture(u_cloudTexture, warpCoords).rg - 0.5) * u_cloudWarpIntensity;
        return texture(u_cloudTexture, baseCoords + warp).r;
    }

    void renderPlanet(vec2 coords, vec2 center, float radius, vec3 lightDir) {
        float angle = -u_time * u_rotationSpeed;
        SphereData sphere = calculateSphereData(coords, center, radius, angle);
        
        vec4 terrainColor  = defineTerrainColor(sphere.noiseValue);
        float shadowFactor = calculateCloudShadow(sphere.uv);
        
        vec3 litColor = lambertianDiffuse(sphere.normal, lightDir, terrainColor.rgb);

        if (sphere.noiseValue < 0.4) { 
            litColor += calculateWaterSpecular(sphere.normal, lightDir); 
        }

        float glowPower = calculateGlowPower(coords, center, radius, u_glowSize);
        vec3 glowColor  = calculateGlowColor(glowPower, vec3(0.5, 0.7, 1.0));
        litColor += glowColor;

        outColor = vec4(litColor * shadowFactor, 1.0);
    }

    void renderClouds(vec2 coords, vec2 center, float radius, vec3 lightDir) {
        vec3 normal;
        normal.x = (coords.x - center.x) / radius;
        normal.y = (coords.y - center.y) / radius;
        float dist = distance(coords, center) / radius;
        normal.z = sqrt(1.0 - dist * dist);
        
        float u = 0.5 + atan(normal.z, normal.x) / (2.0 * 3.14159);
        float v = 0.5 - asin(normal.y) / 3.14159;
        
        float cloudValue = getCloudValue(vec2(u, v));
        
        if (cloudValue > u_cloudThreshold) {
            float dynamicOpacity = u_cloudOpacity * smoothstep(u_cloudThreshold, 1.0, cloudValue); 
            vec3 litColor = lambertianDiffuse(normal, lightDir, vec3(1.0));

            float glowPower = calculateGlowPower(coords, center, radius, 10.0);
            vec3 glowColor = calculateGlowColor(glowPower, vec3(0.5, 0.7, 1.0));
           
            litColor += glowColor;
            outColor = vec4(litColor, dynamicOpacity);
        } else {
            discard;
        }
    }

    void main() {
        float radius = u_planetRadius;
        float aspectRatio = u_resolution.x / u_resolution.y;
        vec2 center = vec2(0.5 * aspectRatio, 0.5);
        vec2 correctedCoords = v_texCoord;
        correctedCoords.x *= aspectRatio;
        
        float dist = distance(correctedCoords, center) / radius;
        float lightAngle = u_time * u_lightSpeed + u_lightAngle;
        vec3 lightDirection = calculateLightDirection(lightAngle, u_lightPitch);
        
        if (u_renderPass == 0) {
            if (dist > radius * 2.0) discard;
            renderPlanet(correctedCoords, center, radius, lightDirection);
        }
        else if (u_renderPass == 1) {
            float atmosphere = 1.0 + u_atmosphereThickness;
            if (dist > (radius * 2.0) * atmosphere) discard;
            
            float adjustedRadius = radius * atmosphere;
            renderClouds(correctedCoords, center, adjustedRadius, lightDirection);
        }
    }
`;            

// float bandCenter = 0.5;
// float bandWidth = 0.1;
// if (abs(v - bandCenter) > bandWidth / 2.0) {
//     discard;
// }