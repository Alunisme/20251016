// =================================================================
// 步驟一：模擬成績數據接收
// -----------------------------------------------------------------


// let scoreText = "成績分數: " + finalScore + "/" + maxScore;
// 確保這是全域變數
let finalScore = 0; 
let maxScore = 0;
let scoreText = ""; // 用於 p5.js 繪圖的文字

// !!! 新增：用於煙火效果的全域變數 !!!
let fireworks = []; // 儲存 Firework 物件的陣列
const GRAVITY = 0.2; // 重力常數


window.addEventListener('message', function (event) {
    // 執行來源驗證...
    // ...
    const data = event.data;
    
    if (data && data.type === 'H5P_SCORE_RESULT') {
        
        // !!! 關鍵步驟：更新全域變數 !!!
        finalScore = data.score; // 更新全域變數
        maxScore = data.maxScore;
        scoreText = `最終成績分數: ${finalScore}/${maxScore}`;
        
        console.log("新的分數已接收:", scoreText); 
        
        // ----------------------------------------
        // 關鍵步驟 2: 呼叫重新繪製 
        // ----------------------------------------
        if (typeof redraw === 'function') {
            redraw(); 
        }
    }
}, false);


// =================================================================
// 步驟二：使用 p5.js 繪製分數 (在網頁 Canvas 上顯示)
// -----------------------------------------------------------------

function setup() { 
    // ... (其他設置)
    createCanvas(windowWidth / 2, windowHeight / 2); 
    background(255); 
    // 移除 noLoop()
    
    // 設定 HSB 顏色模式 (色相、飽和度、亮度)，色相範圍為 0-255
    colorMode(HSB, 255); 
} 

// score_display.js 中的 draw() 函數片段

function draw() { 
    // 使用帶有透明度的背景 (Alpha = 30)，產生粒子殘影 (Trail Effect)
    background(255, 30); 

    // 計算百分比
    let percentage = (finalScore / maxScore) * 100;
    
    // -----------------------------------------------------------------
    // B. 根據分數觸發不同的幾何圖形反映 & 煙火特效
    // -----------------------------------------------------------------
    
    if (percentage >= 90) {
        // 90分以上：新增一個煙火（每 30 幀新增一次，產生連發效果）
        if (frameCount % 30 === 0) {
            // 隨機在下方寬度的 1/4 到 3/4 範圍內發射
            let startX = random(width / 4, width * 3 / 4);
            fireworks.push(new Firework(startX, height)); 
        }
        
        // 【關鍵修改：使用 push/pop 隔離繪圖狀態】
        push();
        // 畫一個大圓圈代表完美 [7]
        fill(0, 200, 50, 150); // 綠色 (RGBA 格式)
        noStroke(); 
        circle(width / 2, height / 2 + 150, 150);
        pop(); // 恢復之前的繪圖狀態 (確保粒子可以正確使用 stroke)
        
    } else if (percentage >= 60) {
        // 【關鍵修改：使用 push/pop 隔離繪圖狀態】
        push();
        // 畫一個方形 [4]
        fill(255, 181, 35, 150);
        rectMode(CENTER);
        rect(width / 2, height / 2 + 150, 150, 150);
        pop(); // 恢復之前的繪圖狀態
    } 
    
    // 處理和繪製煙火
    for (let i = fireworks.length - 1; i >= 0; i--) {
        fireworks[i].update();
        fireworks[i].show();
        // 如果煙火已「燃燒完畢」，則從陣列中移除
        if (fireworks[i].isFinished()) {
            fireworks.splice(i, 1);
        }
    }
    
    // -----------------------------------------------------------------
    // A. 根據分數區間改變文本顏色和內容 (畫面反映一)
    // -----------------------------------------------------------------
    
    // 【建議：使用 push/pop 隔離文字樣式，雖然不是主要問題，但能避免潛在衝突】
    push();
    textSize(80); 
    textAlign(CENTER);
    
    if (percentage >= 90) {
        fill(0, 200, 50); 
        text("恭喜！優異成績！", width / 2, height / 2 - 50);
        
    } else if (percentage >= 60) {
        fill(255, 181, 35); 
        text("成績良好，請再接再厲。", width / 2, height / 2 - 50);
        
    } else if (percentage > 0) {
        fill(200, 0, 0); 
        text("需要加強努力！", width / 2, height / 2 - 50);
        
    } else {
        fill(150);
        text(scoreText, width / 2, height / 2);
    }
    pop();

    // 顯示具體分數
    textSize(50);
    fill(50);
    text(`得分: ${finalScore}/${maxScore}`, width / 2, height / 2 + 50);
}


// =================================================================
// 步驟三：新增 Firework 和 Particle 類別 (實現煙火特效)
// -----------------------------------------------------------------

/**
 * 粒子類別：構成煙火爆炸後的單個點
 */
class Particle {
    constructor(x, y, hue) {
        this.pos = createVector(x, y); // 位置
        this.vel = p5.Vector.random2D(); // 隨機速度向量
        // 增大初始速度範圍，讓爆炸感更強烈
        this.vel.mult(random(5, 15)); 
        this.acc = createVector(0, 0); // 加速度
        this.lifespan = 255; // 生命值 (控制透明度)
        this.hue = hue; // 顏色
    }

    applyForce(force) {
        this.acc.add(force);
    }

    update() {
        this.applyForce(createVector(0, GRAVITY)); // 施加重力
        this.vel.add(this.acc); // 更新速度
        // 摩擦力/空氣阻力，讓粒子慢下來
        this.vel.mult(0.95); 
        this.pos.add(this.vel); // 更新位置
        this.acc.mult(0); // 重設加速度
        // 【修改點】減少透明度降低速度，讓粒子壽命更長一點，看得更清楚
        this.lifespan -= 2; 
    }

    show() {
        // point() 依賴 stroke() 來繪製
        strokeWeight(3);
        // HSB 模式下，色相(hue)是 0-255，飽和度(saturation)和亮度(brightness)設定為 255 (最大值) 
        stroke(this.hue, 255, 255, this.lifespan); 
        point(this.pos.x, this.pos.y);
    }

    isFinished() {
        return this.lifespan < 0; // 如果生命值小於 0，則完成
    }
}


/**
 * 煙火類別：控制一個完整的煙火流程 (火箭上升 -> 爆炸)
 */
class Firework {
    constructor(x, y) {
        this.pos = createVector(x, y); // 初始位置 (底部中央)
        this.vel = createVector(0, random(-10, -15)); // 初始向上速度
        this.acc = createVector(0, 0); // 加速度
        this.hue = random(255); // 隨機顏色 (用於火箭上升階段)
        this.exploded = false; // 是否已爆炸
        this.particles = []; // 爆炸後的粒子陣列
    }

    applyForce(force) {
        this.acc.add(force);
    }

    update() {
        if (!this.exploded) {
            // 火箭上升階段
            this.applyForce(createVector(0, GRAVITY)); // 施加重力
            this.vel.add(this.acc);
            this.pos.add(this.vel);
            this.acc.mult(0);

            // 檢查是否達到爆炸頂點 (向上速度轉為向下，即 vel.y >= 0)
            if (this.vel.y >= 0) {
                this.explode();
                this.exploded = true;
            }
        } else {
            // 爆炸後粒子階段
            for (let i = this.particles.length - 1; i >= 0; i--) {
                this.particles[i].update();
                if (this.particles[i].isFinished()) {
                    this.particles.splice(i, 1);
                }
            }
        }
    }

    explode() {
        // 增加粒子數量到 150 個，讓爆炸更密集
        for (let i = 0; i < 150; i++) {
            // 讓每個粒子都有一個隨機的色相，製造繽紛效果
            this.particles.push(new Particle(this.pos.x, this.pos.y, random(255)));
        }
    }

    show() {
        if (!this.exploded) {
            // 繪製火箭上升
            strokeWeight(4);
            stroke(this.hue, 255, 255); 
            point(this.pos.x, this.pos.y);
        } else {
            // 繪製粒子
            for (let particle of this.particles) {
                particle.show();
            }
        }
    }

    isFinished() {
        // 如果已爆炸且所有粒子都消失，則完成
        return this.exploded && this.particles.length === 0;
    }
}
