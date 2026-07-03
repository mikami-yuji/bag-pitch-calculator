// PAC-PITCH | 袋ピッチ・出来高計算機 ロジック

// 袋サイズマスターデータ (袋サイズ一覧.xlsx より抽出)
const MASTER_DATA = {
    poly_tube: [
        { volume: "1kg", width: 200, length: 280 },
        { volume: "1.4kg", width: 200, length: 320 },
        { volume: "1.5kg", width: 200, length: 320 },
        { volume: "2kg", width: 220, length: 350 },
        { volume: "3kg", width: 250, length: 400 },
        { volume: "4kg", width: 260, length: 450 },
        { volume: "5kg", width: 280, length: 470 },
        { volume: "8kg", width: 320, length: 530 },
        { volume: "10kg", width: 340, length: 570 }
    ],
    side_seal: [
        { volume: "1kg", width: 220, length: 280 },
        { volume: "1.4kg", width: 220, length: 320 },
        { volume: "1.5kg", width: 220, length: 320 },
        { volume: "2kg", width: 240, length: 350 },
        { volume: "3kg", width: 270, length: 400 },
        { volume: "4kg", width: 280, length: 450 },
        { volume: "5kg", width: 300, length: 470 },
        { volume: "8kg", width: 340, length: 530 },
        { volume: "10kg", width: 360, length: 570 }
    ]
};

// スナップ用規格値プリセット
const SNAP_PRESETS = {
    width: [200, 220, 240, 250, 260, 270, 280, 300, 320, 340, 360],
    length: [280, 320, 350, 400, 450, 470, 530, 570],
    lossRate: [0, 3, 5, 10],
    riceYieldRate: [80, 90, 95, 100]
};

// スナップの吸着しきい値（許容範囲）
const SNAP_THRESHOLDS = {
    width: 15,       // ±15mm
    length: 30,      // ±30mm
    lossRate: 0.8,   // ±0.8%
    riceYieldRate: 1.0 // ±1.0%
};

// アプリケーションの状態
let state = {
    bagType: 'poly_tube',     // 'poly_tube' | 'side_seal'
    volume: '1kg',            // '1kg' ~ '10kg' | 'custom'
    width: 200,               // mm
    length: 280,              // mm
    lossRate: 5.0,            // %
    calcMode: 'length_to_bags', // 'length_to_bags' | 'bags_to_length' | 'rice_to_bags'
    rollLength: 4000,         // m
    targetBags: 10000,        // 枚
    riceAmount: 10,           // 米総量（初期値 10t）
    riceUnit: 't',            // 't' | 'kg' | '俵'
    bagCapacity: 5,           // 1袋あたりの容量 (kg)
    riceYieldRate: 100.0      // お米の歩留まり (%) (初期値 100.0%)
};

// アニメーション用の現在表示値
let currentDisplayValue = 0;
let animationFrameId = null;

// DOM要素の参照取得
const elements = {
    btnPolyTube: document.getElementById('btn-poly-tube'),
    btnSideSeal: document.getElementById('btn-side-seal'),
    volumeGrid: document.getElementById('volume-grid'),
    
    sliderWidth: document.getElementById('slider-width'),
    inputWidth: document.getElementById('input-width'),
    badgeWidth: document.getElementById('badge-width'),
    
    sliderLength: document.getElementById('slider-length'),
    inputLength: document.getElementById('input-length'),
    badgeLength: document.getElementById('badge-length'),
    
    sliderLossRate: document.getElementById('slider-loss-rate'),
    inputLossRate: document.getElementById('input-loss-rate'),
    badgeLossRate: document.getElementById('badge-loss-rate'),
    
    tabLenToBags: document.getElementById('tab-len-to-bags'),
    tabBagsToLen: document.getElementById('tab-bags-to-len'),
    tabRiceToBags: document.getElementById('tab-rice-to-bags'),
    
    groupRollLength: document.getElementById('group-roll-length'),
    inputRollLength: document.getElementById('input-roll-length'),
    
    groupTargetBags: document.getElementById('group-target-bags'),
    inputTargetBags: document.getElementById('input-target-bags'),
    
    groupRiceToBags: document.getElementById('group-rice-to-bags'),
    inputRiceAmount: document.getElementById('input-rice-amount'),
    riceUnitToggle: document.getElementById('rice-unit-toggle'),
    riceAmountUnitLabel: document.getElementById('rice-amount-unit-label'),
    riceQuickLinks: document.getElementById('rice-quick-links'),
    inputBagCapacity: document.getElementById('input-bag-capacity'),
    
    sliderRiceYield: document.getElementById('slider-rice-yield'),
    inputRiceYield: document.getElementById('input-rice-yield'),
    badgeRiceYield: document.getElementById('badge-rice-yield'),
    
    resultTitleLabel: document.getElementById('result-title-label'),
    mainResultValue: document.getElementById('main-result-value'),
    mainResultUnit: document.getElementById('main-result-unit'),
    
    detailSubLabel1: document.getElementById('detail-sub-label-1'),
    detailSubVal1: document.getElementById('detail-sub-val-1'),
    detailSubLabel2: document.getElementById('detail-sub-label-2'),
    detailSubVal2: document.getElementById('detail-sub-val-2'),
    
    infoWidthWarning: document.getElementById('info-width-warning')
};

// 初期化処理
/**
 * @returns {void}
 */
function init() {
    generateVolumeGrid();
    setupEventListeners();
    applyStateToUI();
    calculate(true); // 初期計算はアニメーション付きで実行
}

// 量目グリッドのボタン生成
function generateVolumeGrid() {
    elements.volumeGrid.innerHTML = '';
    const currentList = MASTER_DATA[state.bagType];
    
    currentList.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'vol-btn';
        btn.textContent = item.volume;
        btn.dataset.volume = item.volume;
        if (state.volume === item.volume) {
            btn.classList.add('active');
        }
        btn.addEventListener('click', () => selectVolume(item.volume));
        elements.volumeGrid.appendChild(btn);
    });
}

// イベントリスナーの設定
/**
 * @returns {void}
 */
function setupEventListeners() {
    // 袋のタイプ切り替え
    elements.btnPolyTube.addEventListener('click', () => setBagType('poly_tube'));
    elements.btnSideSeal.addEventListener('click', () => setBagType('side_seal'));

    // 寸法設定：幅
    setupSyncInputs(
        elements.sliderWidth, 
        elements.inputWidth, 
        elements.badgeWidth, 
        'width', 
        'mm',
        checkCustomSize
    );

    // 寸法設定：長さ/ピッチ
    setupSyncInputs(
        elements.sliderLength, 
        elements.inputLength, 
        elements.badgeLength, 
        'length', 
        'mm',
        checkCustomSize
    );

    // 製造ロス率
    setupSyncInputs(
        elements.sliderLossRate, 
        elements.inputLossRate, 
        elements.badgeLossRate, 
        'lossRate', 
        '%',
        () => calculate(false)
    );

    // 計算モード切り替え
    elements.tabLenToBags.addEventListener('click', () => setCalcMode('length_to_bags'));
    elements.tabBagsToLen.addEventListener('click', () => setCalcMode('bags_to_length'));
    elements.tabRiceToBags.addEventListener('click', () => setCalcMode('rice_to_bags'));

    // モードA: 原反長さ入力
    elements.inputRollLength.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value) || 0;
        state.rollLength = Math.max(0, val);
        updateQuickLinksActive('group-roll-length', state.rollLength);
        calculate(false);
    });

    // モードB: 目標枚数入力
    elements.inputTargetBags.addEventListener('input', (e) => {
        let val = parseInt(e.target.value, 10) || 0;
        state.targetBags = Math.max(0, val);
        updateQuickLinksActive('group-target-bags', state.targetBags);
        calculate(false);
    });

    // モードC: お米の総量入力
    elements.inputRiceAmount.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value) || 0;
        state.riceAmount = Math.max(0, val);
        updateQuickLinksActive('group-rice-to-bags', state.riceAmount);
        calculate(false);
    });

    // モードC: 1袋あたりの容量入力
    elements.inputBagCapacity.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value) || 0;
        state.bagCapacity = Math.max(0.1, val);
        
        // 容量が手動変更された場合、選択されている量目とズレたらカスタムにする
        const currentVolNum = parseFloat(state.volume);
        if (state.volume !== 'custom' && currentVolNum !== state.bagCapacity) {
            state.volume = 'custom';
            const buttons = elements.volumeGrid.querySelectorAll('.vol-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
        }
        
        calculate(false);
    });

    // モードC: お米の単位切り替え
    elements.riceUnitToggle.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const unit = btn.dataset.unit;
            setRiceUnit(unit);
        });
    });

    // モードC: お米の歩留まり率
    setupSyncInputs(
        elements.sliderRiceYield, 
        elements.inputRiceYield, 
        elements.badgeRiceYield, 
        'riceYieldRate', 
        '%',
        () => calculate(false)
    );

    // クイックリンクボタンのイベント登録
    setupQuickLinks();
}

// スライダーと数値入力の同期ヘルパー
/**
 * @param {HTMLInputElement} slider
 * @param {HTMLInputElement} numInput
 * @param {HTMLElement} badge
 * @param {string} stateKey
 * @param {string} unit
 * @param {Function} callback
 * @returns {void}
 */
function setupSyncInputs(slider, numInput, badge, stateKey, unit, callback) {
    const update = (val) => {
        state[stateKey] = val;
        slider.value = val;
        numInput.value = val;
        badge.textContent = `${val} ${unit}`;
        
        if (callback) callback();
    };

    slider.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value);
        
        // スナップ処理（スライダーのドラッグ操作時のみ適用）
        const presets = SNAP_PRESETS[stateKey];
        const threshold = SNAP_THRESHOLDS[stateKey];
        if (presets && threshold !== undefined) {
            for (const preset of presets) {
                if (Math.abs(val - preset) <= threshold) {
                    // スナップした瞬間に視覚的な強調エフェクトをトリガー
                    if (state[stateKey] !== preset) {
                        triggerSnapFeedback(badge);
                    }
                    val = preset;
                    slider.value = preset;
                    break;
                }
            }
        }
        
        update(val);
    });

    numInput.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value);
        if (isNaN(val)) return;
        
        // 最小値と最大値の制限（手入力時はスナップを無効にするため、スナップ処理は通さない）
        const min = parseFloat(numInput.min);
        const max = parseFloat(numInput.max);
        val = Math.max(min, Math.min(max, val));
        
        update(val);
    });
}

// スナップ時の視覚フィードバック
/**
 * @param {HTMLElement} badgeEl
 * @returns {void}
 */
function triggerSnapFeedback(badgeEl) {
    if (!badgeEl) return;
    badgeEl.classList.remove('snap-highlight');
    // リフローを発生させてアニメーションを再トリガー可能にする
    void badgeEl.offsetWidth;
    badgeEl.classList.add('snap-highlight');
}



// クイックリンクボタンの設定
/**
 * @returns {void}
 */
function setupQuickLinks() {
    document.querySelectorAll('.quick-links').forEach(container => {
        const parentId = container.parentElement.id;
        // お米総量のクイックリンクは動的生成するため、ここではバインドしない
        if (parentId === 'group-rice-to-bags') return;
        
        const buttons = container.querySelectorAll('.link-btn');
        
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const val = parseFloat(btn.dataset.val);
                
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                if (parentId === 'group-roll-length') {
                    elements.inputRollLength.value = val;
                    state.rollLength = val;
                } else if (parentId === 'group-target-bags') {
                    elements.inputTargetBags.value = val;
                    state.targetBags = val;
                }
                
                calculate(true); // クイック選択時はアニメーションあり
            });
        });
    });
}

// クイックリンクのアクティブクラス手動更新（手入力された時用）
/**
 * @param {string} parentId
 * @param {number} currentVal
 * @returns {void}
 */
function updateQuickLinksActive(parentId, currentVal) {
    const container = document.getElementById(parentId);
    if (!container) return;
    
    const buttons = container.querySelectorAll('.link-btn');
    buttons.forEach(btn => {
        const val = parseFloat(btn.dataset.val);
        if (val === currentVal) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// お米の総量クイックリンクの動的更新
/**
 * @param {string} unit - 't' | 'kg' | '俵'
 * @returns {void}
 */
function updateRiceQuickLinks(unit) {
    let presets = [];
    if (unit === 't') {
        presets = [1, 5, 10, 30];
    } else if (unit === 'kg') {
        presets = [500, 1000, 5000, 10000];
    } else { // '俵'
        presets = [10, 50, 100, 500];
    }

    elements.riceQuickLinks.innerHTML = '';
    presets.forEach(val => {
        const btn = document.createElement('button');
        btn.className = 'link-btn';
        btn.textContent = val.toLocaleString() + (unit === '俵' ? '俵' : unit);
        btn.dataset.val = val;
        
        if (state.riceAmount === val) {
            btn.classList.add('active');
        }
        
        btn.addEventListener('click', () => {
            elements.inputRiceAmount.value = val;
            state.riceAmount = val;
            
            // アクティブ状態の切り替え
            elements.riceQuickLinks.querySelectorAll('.link-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            calculate(true);
        });
        
        elements.riceQuickLinks.appendChild(btn);
    });
}

// お米の単位設定と数値変換
/**
 * @param {string} newUnit - 't' | 'kg' | '俵'
 * @returns {void}
 */
function setRiceUnit(newUnit) {
    const oldUnit = state.riceUnit;
    if (oldUnit === newUnit) return;
    
    // 旧単位からkgに変換
    let amountInKg = state.riceAmount;
    if (oldUnit === 't') {
        amountInKg = state.riceAmount * 1000;
    } else if (oldUnit === '俵') {
        amountInKg = state.riceAmount * 60;
    }
    
    // 新単位へ変換
    let newAmount = amountInKg;
    if (newUnit === 't') {
        newAmount = amountInKg / 1000;
    } else if (newUnit === '俵') {
        newAmount = amountInKg / 60;
    }
    
    // 見栄えのために小数点以下第3位までに丸める
    newAmount = Math.round(newAmount * 1000) / 1000;
    
    state.riceUnit = newUnit;
    state.riceAmount = newAmount;
    elements.inputRiceAmount.value = newAmount;
    
    // 単位ラベル更新
    elements.riceAmountUnitLabel.textContent = newUnit;
    
    // トグルボタンのアクティブ切り替え
    elements.riceUnitToggle.querySelectorAll('.toggle-btn').forEach(btn => {
        if (btn.dataset.unit === newUnit) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // クイックリンク更新
    updateRiceQuickLinks(newUnit);
    
    calculate(false);
}

// 状態をUI要素に反映
/**
 * @returns {void}
 */
function applyStateToUI() {
    // トグルのアクティブ
    if (state.bagType === 'poly_tube') {
        elements.btnPolyTube.classList.add('active');
        elements.btnSideSeal.classList.remove('active');
    } else {
        elements.btnPolyTube.classList.remove('active');
        elements.btnSideSeal.classList.add('active');
    }

    // スライダーと入力数値
    elements.sliderWidth.value = state.width;
    elements.inputWidth.value = state.width;
    elements.badgeWidth.textContent = `${state.width} mm`;

    elements.sliderLength.value = state.length;
    elements.inputLength.value = state.length;
    elements.badgeLength.textContent = `${state.length} mm`;

    elements.sliderLossRate.value = state.lossRate;
    elements.inputLossRate.value = state.lossRate;
    elements.badgeLossRate.textContent = `${state.lossRate.toFixed(1)} %`;

    elements.inputRollLength.value = state.rollLength;
    elements.inputTargetBags.value = state.targetBags;

    // 米総量および1袋あたり容量
    elements.inputRiceAmount.value = state.riceAmount;
    elements.inputBagCapacity.value = state.bagCapacity;
    elements.riceAmountUnitLabel.textContent = state.riceUnit;

    // 米歩留まり
    elements.sliderRiceYield.value = state.riceYieldRate;
    elements.inputRiceYield.value = state.riceYieldRate;
    elements.badgeRiceYield.textContent = `${state.riceYieldRate.toFixed(1)} %`;

    // 米単位トグル
    elements.riceUnitToggle.querySelectorAll('.toggle-btn').forEach(btn => {
        if (btn.dataset.unit === state.riceUnit) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    updateQuickLinksActive('group-roll-length', state.rollLength);
    updateQuickLinksActive('group-target-bags', state.targetBags);
    updateRiceQuickLinks(state.riceUnit);

    // 警告カード表示制御
    updateWarningCard();
}

// 袋タイプの切り替え
/**
 * @param {string} type - 'poly_tube' | 'side_seal'
 * @returns {void}
 */
function setBagType(type) {
    if (state.bagType === type) return;
    state.bagType = type;
    
    // 量目グリッドのボタンを再生成
    generateVolumeGrid();
    
    // 同じ量目があればそのサイズを適用、無ければカスタム状態にする
    if (state.volume !== 'custom') {
        const match = MASTER_DATA[state.bagType].find(item => item.volume === state.volume);
        if (match) {
            state.width = match.width;
            state.length = match.length;
            
            // 1袋あたりの容量も連動して更新
            const volNum = parseFloat(state.volume);
            if (!isNaN(volNum)) {
                state.bagCapacity = volNum;
            }
        } else {
            state.volume = 'custom';
        }
    }
    
    applyStateToUI();
    calculate(true);
}

// 量目（サイズ）ボタンの選択
/**
 * @param {string} volumeName
 * @returns {void}
 */
function selectVolume(volumeName) {
    state.volume = volumeName;
    
    // アクティブクラスの切り替え
    const buttons = elements.volumeGrid.querySelectorAll('.vol-btn');
    buttons.forEach(btn => {
        if (btn.dataset.volume === volumeName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // マスターデータの適用
    const match = MASTER_DATA[state.bagType].find(item => item.volume === volumeName);
    if (match) {
        state.width = match.width;
        state.length = match.length;
        
        // 1袋あたりの容量も連動して更新
        const volNum = parseFloat(volumeName);
        if (!isNaN(volNum)) {
            state.bagCapacity = volNum;
        }
        
        applyStateToUI();
        calculate(true); // サイズ変更時はアニメーション
    }
}

// 手動で寸法を変更したときに、マスター選択を解除する
function checkCustomSize() {
    const match = MASTER_DATA[state.bagType].find(
        item => item.volume === state.volume && item.width === state.width && item.length === state.length
    );
    
    if (!match) {
        state.volume = 'custom';
        const buttons = elements.volumeGrid.querySelectorAll('.vol-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
    } else if (state.volume === 'custom' && match) {
        state.volume = match.volume;
        const buttons = elements.volumeGrid.querySelectorAll('.vol-btn');
        buttons.forEach(btn => {
            if (btn.dataset.volume === match.volume) {
                btn.classList.add('active');
            }
        });
    }
    
    updateWarningCard();
    calculate(false); // スライダー移動中はリアルタイム（アニメーションなし）で計算
}

// 警告カードの動的表示と文言調整
function updateWarningCard() {
    if (state.volume !== 'custom') {
        // 現在選択中の量目において、もう一方のタイプのサイズ情報を取得
        const otherType = state.bagType === 'poly_tube' ? 'side_seal' : 'poly_tube';
        const currentSize = MASTER_DATA[state.bagType].find(item => item.volume === state.volume);
        const otherSize = MASTER_DATA[otherType].find(item => item.volume === state.volume);
        
        if (currentSize && otherSize && currentSize.width !== otherSize.width) {
            elements.infoWidthWarning.classList.remove('hidden');
            
            const polyWidth = state.bagType === 'poly_tube' ? currentSize.width : otherSize.width;
            const sideWidth = state.bagType === 'side_seal' ? currentSize.width : otherSize.width;
            
            elements.infoWidthWarning.querySelector('.info-card-text').innerHTML = `
                <strong>幅サイズに関する注意点:</strong><br>
                量目「${state.volume}」の規格幅は、<strong>ポリチューブで ${polyWidth} mm</strong>、<strong>サイドシールで ${sideWidth} mm</strong> となり、仕上がり幅が20mm異なります。ご注文・製造仕様書の作成時には十分ご注意ください。
            `;
            return;
        }
    }
    elements.infoWidthWarning.classList.add('hidden');
}

// 計算モードの切り替え
/**
 * @param {string} mode - 'length_to_bags' | 'bags_to_length' | 'rice_to_bags'
 * @returns {void}
 */
function setCalcMode(mode) {
    if (state.calcMode === mode) return;
    state.calcMode = mode;
    
    if (mode === 'length_to_bags') {
        elements.tabLenToBags.classList.add('active');
        elements.tabBagsToLen.classList.remove('active');
        elements.tabRiceToBags.classList.remove('active');
        
        elements.groupRollLength.classList.remove('hidden');
        elements.groupTargetBags.classList.add('hidden');
        elements.groupRiceToBags.classList.add('hidden');
    } else if (mode === 'bags_to_length') {
        elements.tabLenToBags.classList.remove('active');
        elements.tabBagsToLen.classList.add('active');
        elements.tabRiceToBags.classList.remove('active');
        
        elements.groupRollLength.classList.add('hidden');
        elements.groupTargetBags.classList.remove('hidden');
        elements.groupRiceToBags.classList.add('hidden');
    } else { // rice_to_bags
        elements.tabLenToBags.classList.remove('active');
        elements.tabBagsToLen.classList.remove('active');
        elements.tabRiceToBags.classList.add('active');
        
        elements.groupRollLength.classList.add('hidden');
        elements.groupTargetBags.classList.add('hidden');
        elements.groupRiceToBags.classList.remove('hidden');
    }
    
    calculate(true); // モード切替時はアニメーション
}

// 計算実行
/**
 * @param {boolean} animate
 * @returns {void}
 */
function calculate(animate = false) {
    // バリデーション
    if (state.length <= 0) return;
    
    let targetVal = 0;
    
    if (state.calcMode === 'length_to_bags') {
        // モードA: 原反長 ➔ 出来高枚数
        elements.resultTitleLabel.textContent = "仕上がり枚数 (ロス控除後)";
        elements.mainResultUnit.textContent = "枚";
        
        const { finishBags, totalBags, lossBags } = calculateLengthToBags(state.rollLength, state.length, state.lossRate);
        targetVal = finishBags;
        
        // サブ情報更新
        elements.detailSubLabel1.textContent = "理論出来高枚数 (ロスなし):";
        elements.detailSubVal1.textContent = `${totalBags.toLocaleString()} 枚`;
        elements.detailSubLabel2.textContent = `うち、想定ロス枚数 (${state.lossRate.toFixed(1)}%):`;
        elements.detailSubVal2.textContent = `${lossBags.toLocaleString()} 枚`;
        
    } else if (state.calcMode === 'bags_to_length') {
        // モードB: 目標枚数 ➔ 必要原反長
        elements.resultTitleLabel.textContent = "必要原反（ロール）長さ";
        elements.mainResultUnit.textContent = "m";
        
        const { requiredLength, totalBags, finishBagsActual, lossBags } = calculateBagsToLength(state.targetBags, state.length, state.lossRate);
        targetVal = requiredLength;
        
        // サブ情報更新
        elements.detailSubLabel1.textContent = "製造総枚数 (ロス込み目安):";
        elements.detailSubVal1.textContent = `${totalBags.toLocaleString()} 枚 (仕上り約 ${finishBagsActual.toLocaleString()} 枚)`;
        elements.detailSubLabel2.textContent = `想定ロス枚数 (${state.lossRate.toFixed(1)}%):`;
        elements.detailSubVal2.textContent = `${lossBags.toLocaleString()} 枚`;
    } else {
        // モードC: お米の総量 ➔ 必要袋数
        elements.resultTitleLabel.textContent = "必要袋数 (仕上がり目標)";
        elements.mainResultUnit.textContent = "枚";
        
        const { finishBags, requiredLength, totalBags, finishBagsActual, lossBags, productWeightInKg } = calculateRiceToBags(
            state.riceAmount,
            state.riceUnit,
            state.bagCapacity,
            state.length,
            state.lossRate,
            state.riceYieldRate
        );
        targetVal = finishBags;
        
        // サブ情報更新
        elements.detailSubLabel1.textContent = "必要原反（ロール）長さ:";
        elements.detailSubVal1.textContent = `${requiredLength.toLocaleString()} m (仕上り約 ${finishBagsActual.toLocaleString()} 枚)`;
        elements.detailSubLabel2.textContent = "製品お米重量 (歩留まり後):";
        elements.detailSubVal2.textContent = `${productWeightInKg.toLocaleString()} kg`;
    }
    
    if (animate) {
        animateValue(targetVal);
    } else {
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        currentDisplayValue = targetVal;
        renderResult(targetVal);
    }
}

// 結果表示の描画 (フォーマット処理含む)
/**
 * @param {number} value
 * @returns {void}
 */
function renderResult(value) {
    if (state.calcMode === 'length_to_bags' || state.calcMode === 'rice_to_bags') {
        // 枚数は整数
        elements.mainResultValue.textContent = Math.round(value).toLocaleString();
    } else {
        // メートル数は小数点第1位まで表示
        elements.mainResultValue.textContent = value.toLocaleString(undefined, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1
        });
    }
}

// 数値カウントアップ/ダウンアニメーション (イージング)
/**
 * @param {number} target
 * @returns {void}
 */
function animateValue(target) {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    
    const start = currentDisplayValue;
    const duration = 250; // ms
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // クアッド・イージング・アウト
        const ease = 1 - (1 - progress) * (1 - progress);
        
        currentDisplayValue = start + (target - start) * ease;
        renderResult(currentDisplayValue);
        
        if (progress < 1) {
            animationFrameId = requestAnimationFrame(update);
        } else {
            currentDisplayValue = target;
            renderResult(target);
            animationFrameId = null;
        }
    }
    
    animationFrameId = requestAnimationFrame(update);
}

// 起動
document.addEventListener('DOMContentLoaded', init);
