
let animationSteps = [];
let currentStepIndex = 0;
let isPaused = false;
let selectedAlgo = '';

window.onload = function () {
    bilgi_ver('d');
    document.getElementById('Dijkstra').classList.add('active');
};

function initTable(cols) {
    let notesDiv = document.getElementById('my-notes');
    notesDiv.innerHTML = `
        <table class="table table-sm table-bordered text-center" style="font-size: 14px; margin-top: 15px; background: white;">
            <thead class="table-light">
                <tr>
                    <th style="width: 100px;">İşlem</th>
                    ${cols.map(c => `<th>${c}</th>`).join('')}
                </tr>
            </thead>
            <tbody id="dist-tbody"></tbody>
        </table>
    `;
}

function addTableRow(statusText, nodeData, cols) {
    let tbody = document.getElementById('dist-tbody');
    if (!tbody) return;
    let tr = document.createElement('tr');
    let tdHTML = `<td style="color: #2e7d32; font-weight: bold;">${statusText}</td>`;
    cols.forEach(c => {
        let val = nodeData[c];
        if (val === Infinity || val === undefined) val = "∞";
        tdHTML += `<td>${val}</td>`;
    });
    tr.innerHTML = tdHTML;
    tbody.appendChild(tr);
}

function logToNotes(message, isError = false) {
    let notesDiv = document.getElementById('my-notes');
    let p = document.createElement('p');
    p.style.margin = "5px 0";
    p.style.padding = "5px";
    p.style.borderBottom = "1px solid #eee";
    p.style.fontSize = "14px";
    if (isError) {
        p.style.color = "#d32f2f";
        p.style.backgroundColor = "#ffebee";
        p.innerHTML = `<strong>⚠️ ${message}</strong>`;
    } else {
        p.style.color = "#2e7d32";
        p.innerHTML = `✔️ ${message}`;
    }
    notesDiv.appendChild(p);
    notesDiv.scrollTop = notesDiv.scrollHeight;
}

function drawPurplePath(distances, prev, startId, targetId) {
    if (distances[targetId] === Infinity || !targetId || !prev[targetId]) {
        let notesDiv = document.getElementById('my-notes');
        let p = document.createElement('p');
        p.innerHTML = `<strong style="color: #d32f2f; font-size:15px;">Hedefe (${targetId}) giden geçerli bir yol bulunamadı!</strong>`;
        notesDiv.appendChild(p);
        return;
    }

    let path = [];
    let curr = targetId;
    let visitedInPath = new Set();

    while (curr !== null && curr !== undefined) {
        if (visitedInPath.has(curr)) {
            let notesDiv = document.getElementById('my-notes');
            let p = document.createElement('p');
            p.innerHTML = `<strong style="color: #d32f2f; font-size:15px;">🚨 Yol hesaplanırken sonsuz döngüden çıkıldı! (Mor boyama iptal edildi)</strong>`;
            notesDiv.appendChild(p);
            return;
        }
        visitedInPath.add(curr);
        path.unshift(curr);

        if (curr === startId) break;
        curr = prev[curr];
    }

    cy.elements().removeClass('highlighted');

    for (let i = 0; i < path.length - 1; i++) {
        let u = path[i];
        let v = path[i + 1];

        let edge = cy.edges().filter(e =>
            (e.source().id() === u && e.target().id() === v) ||
            (e.source().id() === v && e.target().id() === u)
        );

        edge.style({
            'line-color': '#9b59b6',
            'target-arrow-color': '#9b59b6',
            'width': 5
        });
    }

    path.forEach(nodeId => {
        cy.getElementById(nodeId).style({
            'background-color': '#9b59b6',
            'border-width': '3px',
            'border-color': '#8e44ad'
        });
    });

    let notesDiv = document.getElementById('my-notes');
    let p = document.createElement('p');
    p.style.color = "#9b59b6";
    p.style.fontWeight = "bold";
    p.style.fontSize = "16px";
    p.style.marginTop = "15px";
    p.style.backgroundColor = "#f4ecf7";
    p.style.padding = "10px";
    p.style.borderRadius = "5px";
    p.style.border = "2px solid #9b59b6";
    p.innerHTML = `🌟 En Kısa Yol: ${path.join(' &rarr; ')} <br> Toplam Maliyet: ${distances[targetId]}`;
    notesDiv.appendChild(p);
    notesDiv.scrollTop = notesDiv.scrollHeight;
}

function runBellmanFord(startId, targetId) {
    const nodes = cy.nodes().map(n => n.id()).sort();
    if (!nodes.includes(startId)) return alert("Başlangıç düğümü bulunamadı!");

    let distances = {};
    let prev = {};

    nodes.forEach(n => { distances[n] = Infinity; prev[n] = null; });
    distances[startId] = 0;

    animationSteps.push({ type: 'table_init', cols: nodes });

    for (let i = 0; i < nodes.length - 1; i++) {
        let changed = false;

        cy.edges().forEach(edge => {
            const u = edge.source().id();
            const v = edge.target().id();
            const w = Number(edge.data('weight'));


            if (distances[u] !== Infinity && distances[u] + w < distances[v]) {
                distances[v] = distances[u] + w;
                prev[v] = u;
                changed = true;
                animationSteps.push({ type: 'graph', action: () => edge.addClass('highlighted') });
            }


            if (!globalIsDirected && distances[v] !== Infinity && distances[v] + w < distances[u]) {
                distances[u] = distances[v] + w;
                prev[u] = v;
                changed = true;
                animationSteps.push({ type: 'graph', action: () => edge.addClass('highlighted') });
            }
        });


        let data = {};
        nodes.forEach(n => data[n] = distances[n]);
        animationSteps.push({ type: 'table_row', status: `İter ${i + 1}`, data: data, cols: nodes });

        if (!changed) break;
    }
    
    let hasNegativeCycle = false;
    cy.edges().forEach(edge => {
        const u = edge.source().id();
        const v = edge.target().id();
        const w = Number(edge.data('weight'));

        if (distances[u] !== Infinity && distances[u] + w < distances[v]) hasNegativeCycle = true;
        if (!globalIsDirected && distances[v] !== Infinity && distances[v] + w < distances[u]) hasNegativeCycle = true;
    });

    if (hasNegativeCycle) {
        animationSteps.push({ 
            type: 'graph', 
            action: () => {
                const notesArea = document.getElementById('my-notes');
                notesArea.innerHTML += "<br><p style='color: #d9534f; font-weight: bold; text-align: center;'>🚨 Negatif döngü tespit edildi! En kısa yol tanımsız!</p>";
            } 
        });
    } else if (targetId) {
        if (!nodes.includes(targetId)) {
            return alert("Hedef düğümü grafta bulunamadı!");
        }
        animationSteps.push({ type: 'path', action: () => drawPurplePath(distances, prev, startId, targetId) });
    }

    oynat();
}

function drawPurpleMST(mstEdges, totalWeight) {

    cy.elements().removeClass('highlighted');


    mstEdges.forEach(edgeId => {
        cy.getElementById(edgeId).style({
            'line-color': '#9b59b6',
            'target-arrow-color': '#9b59b6',
            'width': 5
        });
    });


    cy.nodes().forEach(node => {
        node.style({
            'background-color': '#9b59b6',
            'border-width': '3px',
            'border-color': '#8e44ad'
        });
    });

    let notesDiv = document.getElementById('my-notes');
    let p = document.createElement('p');
    p.style.color = "#9b59b6";
    p.style.fontWeight = "bold";
    p.style.fontSize = "16px";
    p.style.marginTop = "15px";
    p.style.backgroundColor = "#f4ecf7";
    p.style.padding = "10px";
    p.style.borderRadius = "5px";
    p.style.border = "2px solid #9b59b6";
    p.innerHTML = `🌟 Minimum Yayılan Ağaç (MST) Tamamlandı! <br> Toplam Ağaç Maliyeti: ${totalWeight}`;
    notesDiv.appendChild(p);
    notesDiv.scrollTop = notesDiv.scrollHeight;
}

function temizle() {
    cy.elements().remove();
    nextNodeIndex = 0;
    document.getElementById('my-notes').innerHTML = '';
    globalIsDirected = null;
}

function sifirlama() {
    cy.elements().removeClass('highlighted');
    cy.nodes().removeStyle();
    cy.edges().removeStyle();

    cy.nodes().style('background-color', '#D4818F');
    cy.edges().style('line-color', '#3D5A50').style('target-arrow-color', '#3D5A50');

    animationSteps = [];
    currentStepIndex = 0;
    isPaused = false;
    document.getElementById('my-notes').innerHTML = '';
}

function bilgi_ver(tip) {
    const bilgiDiv = document.querySelector('.alg_bilgi');
    selectedAlgo = tip;

    let text = (tip === 'd')
        ? "<h3 class='baslik'>Dijkstra Algoritması</h3> <p>Dijkstra Algoritması, bir graf üzerindeki <mark><strong>tek kaynaklı en kısa yolları</strong></mark> bulmak için kullanılan bir algoritmadır.<br><br> Pozitif ağırlıklı kenarlar ile çalışır ve adım adım, kaynaktan diğer düğümlere olan en kısa mesafeyi hesaplar.<br><br> Genellikle <mark><strong>yol bulma sistemlerinde ve ağ yönlendirmede</strong></mark> kullanılır.</p>"
        : (tip === 'b')
            ? "<h3 class='baslik'>Bellman-Ford Algoritması</h3> <p>Bellman-Ford Algoritması, <mark><strong>tek kaynaklı en kısa yolları</strong></mark> bulmak için kullanılır.<br><br> Negatif ağırlıklı kenarları da destekler.<br><br> Ağ yönlendirme ve hata tespiti uygulamalarında tercih edilir.</p><p>Yönlü graf kullanınız.</p>"
            : (tip === 'p')
                ? "<h3 class='baslik'>Prim Algoritması</h3> <p>Prim Algoritması, bir grafın <mark><strong>minimum spanning tree</strong></mark>’sini bulur.<br><br> Başlangıç düğümünden başlayarak, en düşük ağırlıklı kenarları seçer.<br><br> Ağ tasarımı ve optimizasyon problemlerinde kullanılır.</p><p>Yönsüz graf kullanınız.</p>"
                : "<h3 class='baslik'>Kruskal Algoritması</h3> <p>Kruskal Algoritması, bir grafın <mark><strong>minimum spanning tree</strong></mark>’sini bulur.<br><br> Kenarları ağırlık sırasına göre seçer ve döngü oluşmasına izin vermez.<br><br> Ağ tasarımı ve grafik problemlerinde sık kullanılır.</p><p>Yönsüz graf kullanınız.</p>";

    bilgiDiv.innerHTML = text;
}

function basla() {
    if (!selectedAlgo) { alert("Algoritma seçin!"); return; }
    sifirlama();

    if (selectedAlgo === 'd' || selectedAlgo === 'b') {
        let title = document.querySelector('#dijkstraModal h6');
        if (title) title.innerText = selectedAlgo === 'd' ? "Dijkstra Ayarları" : "Bellman-Ford Ayarları";
        document.getElementById('dijkstraModal').style.display = 'block';
    }
    else if (selectedAlgo === 'p') runPrim();
    else if (selectedAlgo === 'k') runKruskal();
}

function dijkstraOnayla() {
    const start = document.getElementById('inpStart').value.toUpperCase();
    const target = document.getElementById('inpTarget').value.toUpperCase();
    document.getElementById('dijkstraModal').style.display = 'none';

    if (selectedAlgo === 'd') runDijkstra(start, target);
    else if (selectedAlgo === 'b') runBellmanFord(start, target);
}

async function oynat() {
    while (currentStepIndex < animationSteps.length && !isPaused) {
        await adımadım();
        await new Promise(r => setTimeout(r, 600));
    }
}

function durdur() { 
    isPaused = true; 
}

function devam_et() { 
    isPaused = false; 
    oynat(); 
}

async function adımadım() {
    if (currentStepIndex < animationSteps.length) {
        const step = animationSteps[currentStepIndex];
        if (step.type === 'graph' || step.type === 'path') step.action();
        else if (step.type === 'table_init') initTable(step.cols);
        else if (step.type === 'table_row') addTableRow(step.status, step.data, step.cols);
        else if (step.type === 'log') logToNotes(step.msg, step.isError);
        currentStepIndex++;
    }
}

function runDijkstra(startId, targetId) {
    let nodes = cy.nodes().map(n => n.id()).sort();
    if (!nodes.includes(startId)) return alert("Başlangıç düğümü graf üzerinde bulunamadı!");

    let tableCols = nodes.filter(n => n !== startId);
    let distances = {};
    let prev = {};

    nodes.forEach(n => { distances[n] = Infinity; prev[n] = null; });
    distances[startId] = 0;

    let unvisited = [...nodes];
    let visited = new Set();

    animationSteps.push({ type: 'table_init', cols: tableCols });

    while (unvisited.length > 0) {
        unvisited.sort((a, b) => distances[a] - distances[b]);
        let u = unvisited.shift();
        if (distances[u] === Infinity) break;
        visited.add(u);

        animationSteps.push({ type: 'graph', action: () => cy.getElementById(u).addClass('highlighted') });

        cy.getElementById(u).neighborhood('edge').forEach(edge => {
            let v = edge.target().id() === u ? edge.source().id() : edge.target().id();
            if (globalIsDirected && edge.source().id() !== u) return;

            if (!visited.has(v)) {
                let alt = distances[u] + Number(edge.data('weight'));
                if (alt < distances[v]) {
                    distances[v] = alt;
                    prev[v] = u;
                    animationSteps.push({ type: 'graph', action: () => edge.addClass('highlighted') });
                }
            }
        });

        let data = {}; tableCols.forEach(n => data[n] = distances[n]);
        animationSteps.push({ type: 'table_row', status: u, data: data, cols: tableCols });

        if (u === targetId && targetId !== "") break;
    }

    if (targetId) {
        animationSteps.push({ type: 'path', action: () => drawPurplePath(distances, prev, startId, targetId) });
    }

    oynat();
}

function runPrim() {
    let nodes = cy.nodes().map(n => n.id()).sort();
    let keys = {}; nodes.forEach(n => keys[n] = Infinity);
    keys[nodes[0]] = 0;
    let inMST = new Set(), parents = {};

    let mstEdgesList = [];
    let totalWeight = 0;

    while (inMST.size < nodes.length) {
        let u = null, min = Infinity;
        nodes.forEach(n => { if (!inMST.has(n) && keys[n] < min) { min = keys[n]; u = n; } });
        if (!u) break;
        inMST.add(u);

        if (parents[u]) {
            let pEdge = cy.edges().filter(e => (e.source().id() === u && e.target().id() === parents[u]) || (e.source().id() === parents[u] && e.target().id() === u))[0];
            if (pEdge) {
                mstEdgesList.push(pEdge.id());
                totalWeight += Number(pEdge.data('weight'));
            }
        }

        animationSteps.push({ type: 'log', msg: `${u} düğümü ağa eklendi.` });
        animationSteps.push({
            type: 'graph',
            action: () => {
                cy.getElementById(u).addClass('highlighted');
                if (parents[u]) cy.edges().filter(e => e.source().id() === u && e.target().id() === parents[u] || e.source().id() === parents[u] && e.target().id() === u).addClass('highlighted');
            }
        });

        cy.getElementById(u).neighborhood('edge').forEach(edge => {
            let v = edge.target().id() === u ? edge.source().id() : edge.target().id();
            let w = Number(edge.data('weight'));
            if (!inMST.has(v) && w < keys[v]) { keys[v] = w; parents[v] = u; }
        });
    }

    animationSteps.push({ type: 'path', action: () => drawPurpleMST(mstEdgesList, totalWeight) });
    oynat();
}

function runKruskal() {
    let nodes = cy.nodes().map(n => n.id()).sort();
    let parent = {}; nodes.forEach(n => parent[n] = n);
    function find(i) { return parent[i] === i ? i : find(parent[i]); }
    function union(i, j) { parent[find(i)] = find(j); }

    let edges = cy.edges().sort((a, b) => a.data('weight') - b.data('weight'));

    let mstEdgesList = [];
    let totalWeight = 0;

    edges.forEach(edge => {
        let u = edge.source().id(), v = edge.target().id();
        if (find(u) !== find(v)) {
            union(u, v);

            mstEdgesList.push(edge.id());
            totalWeight += Number(edge.data('weight'));

            animationSteps.push({ type: 'log', msg: `Kenar [${u}-${v}] MST'ye eklendi.` });
            animationSteps.push({ type: 'graph', action: () => { edge.addClass('highlighted'); edge.connectedNodes().addClass('highlighted'); } });
        } else {
            animationSteps.push({ type: 'log', msg: `Kenar [${u}-${v}] reddedildi (DÖNGÜ OLUŞUYOR!)`, isError: true });
        }
    });

    animationSteps.push({ type: 'path', action: () => drawPurpleMST(mstEdgesList, totalWeight) });
    oynat();
}

function disaktarma() { 
    const data = JSON.stringify(cy.json()); 
    const blob = new Blob([data], { type: 'application/json' }); 
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); 
    a.href = url; 
    a.download = 'graf.json'; 
    a.click(); 
}

function iceaktarma() { 
    document.getElementById('importFile').click(); 
}

function handleImport(event) { 
    const file = event.target.files[0]; 
    const reader = new FileReader(); reader.onload = (e) => { cy.json(JSON.parse(e.target.result)); }; 
    reader.readAsText(file); 
}

function node_sil() { 
    if (selectedNodes.length > 0) { 
        selectedNodes.forEach(n => n.remove()); 
        selectedNodes = []; 
    } 
}
