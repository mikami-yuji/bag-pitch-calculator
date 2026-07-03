const {
    calculateLengthToBags,
    calculateBagsToLength,
    calculateRiceToBags
} = require('../calculator.js');

describe('PAC-PITCH Calculation Logic Tests', () => {
    
    // モードAのテスト：原反長 ➔ 出来高枚数
    describe('calculateLengthToBags', () => {
        test('calculates correct bag quantities for standard input', () => {
            const rollLength = 4000; // 4000m
            const length = 280;     // 280mm
            const lossRate = 5.0;   // 5%
            
            const result = calculateLengthToBags(rollLength, length, lossRate);
            
            expect(result.totalBags).toBe(14285);
            expect(result.finishBags).toBe(13570); // floor(14285 * 0.95) = 13570
            expect(result.lossBags).toBe(715);     // 14285 - 13570 = 715
        });

        test('handles zero loss rate correctly', () => {
            const result = calculateLengthToBags(1000, 200, 0);
            expect(result.totalBags).toBe(5000);
            expect(result.finishBags).toBe(5000);
            expect(result.lossBags).toBe(0);
        });
    });

    // モードBのテスト：目標枚数 ➔ 必要原反長
    describe('calculateBagsToLength', () => {
        test('calculates correct required length for standard input', () => {
            const targetBags = 10000; // 10000枚
            const length = 280;       // 280mm
            const lossRate = 5.0;     // 5%
            
            const result = calculateBagsToLength(targetBags, length, lossRate);
            
            expect(result.requiredLength).toBe(2947.4); // (10000 * 280) / (1000 * 0.95) = 2947.368... -> 2947.4
            expect(result.totalBags).toBe(10526);       // floor(2947.4 * 1000 / 280) = 10526
            expect(result.finishBagsActual).toBe(9999);  // floor(10526 * 0.95) = 9999
            expect(result.lossBags).toBe(527);          // 10526 - 9999 = 527
        });
    });

    // モードCのテスト：お米の総量 ➔ 必要袋数
    describe('calculateRiceToBags', () => {
        // トン単位のテスト（歩留まり100%）
        test('calculates correctly with tons (t) unit and 100% yield', () => {
            const riceAmount = 3.0; // 3 t
            const riceUnit = 't';
            const bagCapacity = 5.0; // 5 kg袋
            const length = 470;     // 470 mm
            const lossRate = 5.0;   // 5%
            const riceYieldRate = 100.0; // 100%
            
            const result = calculateRiceToBags(riceAmount, riceUnit, bagCapacity, length, lossRate, riceYieldRate);
            
            expect(result.amountInKg).toBe(3000);
            expect(result.productWeightInKg).toBe(3000);
            expect(result.finishBags).toBe(600); // 3000kg / 5kg = 600枚
            expect(result.requiredLength).toBe(296.8); // (600 * 470) / (1000 * 0.95) = 296.84... -> 296.8
            expect(result.totalBags).toBe(631); // 296.8 * 1000 / 470 = 631.4... -> 631
            expect(result.finishBagsActual).toBe(599); // 631 * 0.95 = 599.45 -> 599
            expect(result.lossBags).toBe(32); // 631 - 599 = 32
        });

        // キログラム単位のテスト（歩留まり90%）
        test('calculates correctly with kilograms (kg) unit and 90% yield', () => {
            const riceAmount = 5000; // 5000 kg
            const riceUnit = 'kg';
            const bagCapacity = 2.0; // 2 kg袋
            const length = 350;     // 350 mm
            const lossRate = 3.0;   // 3%
            const riceYieldRate = 90.0; // 90%
            
            const result = calculateRiceToBags(riceAmount, riceUnit, bagCapacity, length, lossRate, riceYieldRate);
            
            expect(result.amountInKg).toBe(5000);
            expect(result.productWeightInKg).toBe(4500); // 5000 * 0.90 = 4500kg
            expect(result.finishBags).toBe(2250); // 4500kg / 2kg = 2250枚
            expect(result.requiredLength).toBe(811.9); // (2250 * 350) / (1000 * 0.97) = 811.85... -> 811.9
            expect(result.totalBags).toBe(2319); // 811.9 * 1000 / 350 = 2319.7 -> 2319
            expect(result.finishBagsActual).toBe(2249); // 2319 * 0.97 = 2249.43 -> 2249
            expect(result.lossBags).toBe(70);
        });

        // 俵単位のテスト（歩留まり100%）
        test('calculates correctly with hyou (俵) unit and 100% yield', () => {
            const riceAmount = 10; // 10 俵
            const riceUnit = '俵';
            const bagCapacity = 10.0; // 10 kg袋
            const length = 570;     // 570 mm
            const lossRate = 4.0;   // 4%
            const riceYieldRate = 100.0; // 100%
            
            const result = calculateRiceToBags(riceAmount, riceUnit, bagCapacity, length, lossRate, riceYieldRate);
            
            expect(result.amountInKg).toBe(600); // 10 * 60 = 600kg
            expect(result.productWeightInKg).toBe(600);
            expect(result.finishBags).toBe(60); // 600kg / 10kg = 60枚
            expect(result.requiredLength).toBe(35.6); // (60 * 570) / (1000 * 0.96) = 35.625 -> 35.6
            expect(result.totalBags).toBe(62); // 35.6 * 1000 / 570 = 62.4... -> 62
            expect(result.finishBagsActual).toBe(59); // 62 * 0.96 = 59.52 -> 59
            expect(result.lossBags).toBe(3);
        });

        // 端数処理のテスト
        test('handles fractional values by rounding up bag counts', () => {
            const riceAmount = 10;
            const riceUnit = 'kg';
            const bagCapacity = 3.0; // 10 / 3 = 3.333... -> 4枚
            const length = 280;
            const lossRate = 5.0;
            const riceYieldRate = 100.0;

            const result = calculateRiceToBags(riceAmount, riceUnit, bagCapacity, length, lossRate, riceYieldRate);
            expect(result.finishBags).toBe(4);
        });
    });
});
