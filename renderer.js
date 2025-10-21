import { vertexShaderSource, fragmentShaderSource } from './shaders.js';
import { createShader, createProgram } from './webgl-utils.js';

export class Renderer {
    constructor(canvas) {
        this.gl = canvas.getContext("webgl2");
        if (!this.gl) {
            console.error("WebGL 2 not available");
            return;
        }

        this.gl.clearColor(0.0, 0.0, 0.0, 1.0);

        const ext = this.gl.getExtension('OES_texture_float_linear');
        if (ext) {
            console.log("Extensão OES_texture_float_linear habilitada");
            this.supportsLinearFloat = true;
        } else {
            console.warn("OES_texture_float_linear não suportada");
            this.supportsLinearFloat = false;
        }

        this.gl.enable(this.gl.BLEND);
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);

        this.program = createProgram(
            this.gl,
            createShader(this.gl, this.gl.VERTEX_SHADER, vertexShaderSource),
            createShader(this.gl, this.gl.FRAGMENT_SHADER, fragmentShaderSource)
        );

        this.positionAttributeLocation = this.gl.getAttribLocation(this.program, "a_position");
        this.resolutionUniformLocation = this.gl.getUniformLocation(this.program, "u_resolution");
        this.u_noiseTextureLocation    = this.gl.getUniformLocation(this.program, "u_noiseTexture");
        this.u_cloudTextureLocation    = this.gl.getUniformLocation(this.program, "u_cloudTexture");
        this.timeUniformLocation       = this.gl.getUniformLocation(this.program, "u_time");


        this.u_shadowIntensityLocation = this.gl.getUniformLocation(this.program, "u_shadowIntensity");
        this.u_shadowColorLocation     = this.gl.getUniformLocation(this.program, "u_shadowColor");


        this.u_cloudScaleLocation           = this.gl.getUniformLocation(this.program, "u_cloudScale");
        this.u_cloudSpeedLocation           = this.gl.getUniformLocation(this.program, "u_cloudSpeed");
        this.u_cloudThresholdLocation       = this.gl.getUniformLocation(this.program, "u_cloudThreshold");
        this.u_cloudShadowIntensityLocation = this.gl.getUniformLocation(this.program, "u_cloudShadowIntensity");
        this.u_cloudWarpIntensityLocation   = this.gl.getUniformLocation(this.program, "u_cloudWarpIntensity");
        this.u_cloudWarpSpeedLocation       = this.gl.getUniformLocation(this.program, "u_cloudWarpSpeed");
        this.u_cloudOpacityLocation         = this.gl.getUniformLocation(this.program, "u_cloudOpacity");
        this.u_cloudDirectionLocation       = this.gl.getUniformLocation(this.program, "u_cloudDirection");

        this.lightSpeedLocation       = this.gl.getUniformLocation(this.program, "u_lightSpeed");
        this.u_lightAngleLocation     = this.gl.getUniformLocation(this.program, "u_lightAngle");
        this.u_lightPitchLocation     = this.gl.getUniformLocation(this.program, "u_lightPitch");
        this.u_lightRollLocation      = this.gl.getUniformLocation(this.program, "u_lightRoll");
        this.rotationSpeedLocation    = this.gl.getUniformLocation(this.program, "u_rotationSpeed");
        
        this.RenderPassLocation       = this.gl.getUniformLocation(this.program, "u_renderPass");

        this.u_planetRadiusLocation      = this.gl.getUniformLocation(this.program, "u_planetRadius");
        this.u_atmosphereThicknessLocation = this.gl.getUniformLocation(this.program, "u_atmosphereThickness");
        this.u_waterSpecularIntensityLocation = this.gl.getUniformLocation(this.program, "u_waterSpecularIntensity");
        this.u_glowIntensity = this.gl.getUniformLocation(this.program, "u_glowIntensity");
        this.u_glowSize = this.gl.getUniformLocation(this.program, "u_glowSize");
        
        

        const positions = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
        this.positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);

        this.noiseTexture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.noiseTexture);

        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.REPEAT);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.REPEAT);
    }

    render(noiseData, shaderParams, cloudParams, noiseWidth, noiseHeight, voronoiTexture, cloudTexture, renderPass = 0) {
        const gl = this.gl;

        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
        

        gl.useProgram(this.program);

        this.setTime(performance.now() / 1000);
        this.setRenderPass(renderPass);
        this.setNoiseTexture(noiseData, noiseWidth, noiseHeight, cloudTexture);
        this.setShaderParams(shaderParams, cloudParams);

        gl.enableVertexAttribArray(this.positionAttributeLocation);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.vertexAttribPointer(this.positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    setResolution(width, height) {
        this.gl.useProgram(this.program);
        this.gl.uniform2f(this.resolutionUniformLocation, width, height);
    }

    setTime(time) {
        this.gl.useProgram(this.program);
        this.gl.uniform1f(this.timeUniformLocation, time);
    }

    setRenderPass(renderPass) {
        this.gl.useProgram(this.program);
        this.gl.uniform1i(this.RenderPassLocation, renderPass);
    }

    setNoiseTexture(noiseData, width = 512, height = 512, cloudTexture = null) {
        this.gl.activeTexture(this.gl.TEXTURE0);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.noiseTexture);
        this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.R32F, width, height, 0, this.gl.RED, this.gl.FLOAT, noiseData);
        this.gl.uniform1i(this.u_noiseTextureLocation, 0);

        this.gl.activeTexture(this.gl.TEXTURE1);
        this.gl.bindTexture(this.gl.TEXTURE_2D, cloudTexture);
        this.gl.uniform1i(this.u_cloudTextureLocation, 1);
    }

    setShaderParams(params, cloudParams) {
        this.gl.useProgram(this.program);
        this.gl.uniform1f(this.lightSpeedLocation, params.lightSpeed);
        this.gl.uniform1f(this.rotationSpeedLocation, params.rotationSpeed);
        
        this.gl.uniform1f(this.u_lightAngleLocation, params.lightAngle);
        this.gl.uniform1f(this.u_lightPitchLocation, params.lightPitch);
        this.gl.uniform1f(this.u_lightRollLocation, params.lightRoll);
        this.gl.uniform1f(this.u_shadowIntensityLocation, params.shadowIntensity);
        this.gl.uniform3fv(this.u_shadowColorLocation, params.shadowColor);

        this.gl.uniform1f(this.u_cloudScaleLocation, cloudParams.cloudScale);
        this.gl.uniform1f(this.u_cloudSpeedLocation, cloudParams.cloudSpeed);
        this.gl.uniform1f(this.u_cloudShadowIntensityLocation, cloudParams.cloudShadowIntensity);
        this.gl.uniform1f(this.u_cloudWarpIntensityLocation, cloudParams.cloudWarpIntensity);
        this.gl.uniform1f(this.u_cloudWarpSpeedLocation, cloudParams.cloudWarpSpeed);
        this.gl.uniform1f(this.u_cloudThresholdLocation, cloudParams.cloudThreshold);
        this.gl.uniform1f(this.u_cloudOpacityLocation, cloudParams.cloudOpacity);
        this.gl.uniform1f(this.u_cloudDirectionLocation, cloudParams.cloudDirection);

        this.gl.uniform1f(this.u_planetRadiusLocation, params.planetRadius);
        this.gl.uniform1f(this.u_atmosphereThicknessLocation, params.atmosphereThickness);
        this.gl.uniform1f(this.u_waterSpecularIntensityLocation, params.waterSpecularIntensity);
        this.gl.uniform1f(this.u_glowIntensity, params.glowIntensity);
        this.gl.uniform1f(this.u_glowSize, params.glowSize);
        
    }

    clearScreen() {
        const gl = this.gl;
        gl.clear(gl.COLOR_BUFFER_BIT);
    }

}