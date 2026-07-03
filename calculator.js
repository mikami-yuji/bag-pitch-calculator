// PAC-PITCH | 袋ピッチ・出来高計算機 純粋計算ロジック

/**
 * 原反長から出来高枚数を計算する
 * @param {number} rollLength - 原反長(m)
 * @param {number} length - 袋ピッチ(mm)
 * @param {number} lossRate - ロス率(%)
 * @returns {{finishBags: number, totalBags: number, lossBags: number}} 計算結果オブジェクト
 */
function calculateLengthToBags(rollLength, length, lossRate) {
    const totalBags = Math.floor((rollLength * 1000) / length);
    const finishBags = Math.floor(totalBags * (1 - lossRate / 100));
    const lossBags = totalBags - finishBags;
    return { finishBags, totalBags, lossBags };
}

/**
 * 目標枚数から必要原反長を計算する
 * @param {number} targetBags - 目標枚数(枚)
 * @param {number} length - 袋ピッチ(mm)
 * @param {number} lossRate - ロス率(%)
 * @returns {{requiredLength: number, totalBags: number, finishBagsActual: number, lossBags: number}} 計算結果オブジェクト
 */
function calculateBagsToLength(targetBags, length, lossRate) {
    let requiredLength = (targetBags * length) / (1000 * (1 - lossRate / 100));
    requiredLength = Math.round(requiredLength * 10) / 10;
    
    const totalBags = Math.floor((requiredLength * 1000) / length);
    const finishBagsActual = Math.floor(totalBags * (1 - lossRate / 100));
    const lossBags = totalBags - finishBagsActual;
    
    return { requiredLength, totalBags, finishBagsActual, lossBags };
}

/**
 * お米の総量から必要袋数と原反長を計算する
 * @param {number} riceAmount - お米の総量
 * @param {string} riceUnit - 単位 ('t' | 'kg' | '俵')
 * @param {number} bagCapacity - 1袋あたりの容量(kg)
 * @param {number} length - 袋ピッチ(mm)
 * @param {number} lossRate - ロス率(%)
 * @param {number} riceYieldRate - お米の歩留まり率(%)
 * @returns {{finishBags: number, requiredLength: number, totalBags: number, finishBagsActual: number, lossBags: number, amountInKg: number, productWeightInKg: number}} 計算結果オブジェクト
 */
function calculateRiceToBags(riceAmount, riceUnit, bagCapacity, length, lossRate, riceYieldRate) {
    let amountInKg = riceAmount;
    if (riceUnit === 't') {
        amountInKg = riceAmount * 1000;
    } else if (riceUnit === '俵') {
        amountInKg = riceAmount * 60;
    }
    
    // 歩留まりを考慮したお米の重量 (kg)
    const productWeightInKg = amountInKg * (riceYieldRate / 100);
    
    let finishBags = 0;
    if (bagCapacity > 0) {
        finishBags = Math.ceil(productWeightInKg / bagCapacity);
    }
    
    let requiredLength = (finishBags * length) / (1000 * (1 - lossRate / 100));
    requiredLength = Math.round(requiredLength * 10) / 10;
    
    const totalBags = Math.floor((requiredLength * 1000) / length);
    const finishBagsActual = Math.floor(totalBags * (1 - lossRate / 100));
    const lossBags = totalBags - finishBagsActual;
    
    return {
        finishBags,
        requiredLength,
        totalBags,
        finishBagsActual,
        lossBags,
        amountInKg,
        productWeightInKg
    };
}

// テスト用エクスポート（Node.js環境用）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateLengthToBags,
        calculateBagsToLength,
        calculateRiceToBags
    };
}
