d3.csv("digital_diet_mental_health.csv").then(rawData => {
    
    // 1. DATA PREP: Clean typecasting for smooth coordinate mapping channels
    rawData.forEach(d => {
        d.daily_screen_time_hours = +d.daily_screen_time_hours;
        d.phone_usage_hours = +d.phone_usage_hours;
        d.laptop_usage_hours = +d.laptop_usage_hours;
        d.tablet_usage_hours = +d.tablet_usage_hours;
        d.tv_usage_hours = +d.tv_usage_hours;
        d.social_media_hours = +d.social_media_hours;
        d.work_related_hours = +d.work_related_hours;
        d.entertainment_hours = +d.entertainment_hours;
        d.gaming_hours = +d.gaming_hours;
        
        d.sleep_duration_hours = +d.sleep_duration_hours;
        d.mood_rating = +d.mood_rating;
        d.stress_level = +d.stress_level;
        d.physical_activity_hours_per_week = +d.physical_activity_hours_per_week;
        d.caffeine_intake_mg_per_day = +d.caffeine_intake_mg_per_day;
        
        d.weekly_anxiety_score = +d.weekly_anxiety_score;
        d.weekly_depression_score = +d.weekly_depression_score;
        d.mindfulness_minutes_per_day = +d.mindfulness_minutes_per_day;
        d.mental_health_score = +d.mental_health_score;
        
        d.sleep_quality = +d.sleep_quality; 
    });

    let activeAge = "All";
    let activeGender = "All";
    let activeNarrativeCardId = null;

    // INITIALIZE CUSTOM FLOATING HTML TOOLTIP NODE Safely
    let customTooltip = d3.select("#radial-hierarchy-tooltip");
    if (customTooltip.empty()) {
        customTooltip = d3.select("body")
            .append("div")
            .attr("id", "radial-hierarchy-tooltip")
            .style("position", "fixed")
            .style("display", "none")
            .style("min-width", "220px")
            .style("max-width", "280px")
            .style("background-color", "rgba(15, 23, 42, 0.96)")
            .style("color", "var(--bg-page)")
            .style("padding", "10px 14px")
            .style("border-radius", "6px")
            .style("font-size", "11px")
            .style("font-family", "system-ui, sans-serif")
            .style("line-height", "1.5")
            .style("box-shadow", "0 10px 15px -3px rgba(0, 0, 0, 0.3)")
            .style("pointer-events", "all")
            .style("cursor", "grab")
            .style("z-index", "9999")
            .style("user-select", "none");

        // Drag handle indicator
        customTooltip.append("div")
            .attr("id", "tooltip-drag-handle")
            .style("font-size", "9px")
            .style("color", "#475569")
            .style("text-align", "right")
            .style("margin-bottom", "4px")
            .style("letter-spacing", "1px")
            .text("⠿ drag");

        customTooltip.append("div").attr("id", "tooltip-content");

        // Drag logic
        let isDragging = false, dragOffsetX = 0, dragOffsetY = 0;

        const tooltipEl = document.getElementById("radial-hierarchy-tooltip");

        tooltipEl.addEventListener("mousedown", (e) => {
            isDragging = true;
            const rect = tooltipEl.getBoundingClientRect();
            dragOffsetX = e.clientX - rect.left;
            dragOffsetY = e.clientY - rect.top;
            tooltipEl.style.cursor = "grabbing";
            tooltipEl.style.right = "auto";
            tooltipEl.style.transform = "none";
            e.stopPropagation();
        });

        document.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            tooltipEl.style.left = (e.clientX - dragOffsetX) + "px";
            tooltipEl.style.top  = (e.clientY - dragOffsetY) + "px";
        });

        document.addEventListener("mouseup", () => {
            if (isDragging) {
                isDragging = false;
                tooltipEl.style.cursor = "grab";
            }
        });
    }

    // Helper to set tooltip HTML content (uses inner #tooltip-content div)
    function setTooltipHTML(html) {
        const content = document.getElementById("tooltip-content");
        if (content) content.innerHTML = html;
        else customTooltip.html(html);
    }

    // 2. MAIN SYNCED UPDATER ROUTINE
    function updateDashboard() {
        const scatterYKey = document.getElementById("digital-select").value;
        const scatterXKey = document.getElementById("lifestyle-select").value;
        
        const scatterYLabel = document.getElementById("digital-select").options[document.getElementById("digital-select").selectedIndex].text;
        const scatterXLabel = document.getElementById("lifestyle-select").options[document.getElementById("lifestyle-select").selectedIndex].text;

        const scatterTitle = document.getElementById("scatter-chart-title");
        if (scatterTitle) {
            scatterTitle.textContent = `${scatterYLabel} vs ${scatterXLabel} — Bubble Plot`;
        }

        const isNegativeMetric = (scatterXKey === "stress_level");

        const legendTitleElement = document.getElementById("legend-dynamic-title");
        const redLabel = document.getElementById("legend-text-red");
        const orangeLabel = document.getElementById("legend-text-orange");
        const greenLabel = document.getElementById("legend-text-green");

        if (isNegativeMetric) {
            if (legendTitleElement) legendTitleElement.textContent = "PERCEIVED STRESS STATUS:";
            if (redLabel) redLabel.textContent = "High Stress (8–10)";
            if (orangeLabel) orangeLabel.textContent = "Moderate (5–7)";
            if (greenLabel) greenLabel.textContent = "Low Stress (1–4)";
        } else {
            if (legendTitleElement) legendTitleElement.textContent = "SLEEP QUALITY KEY:";
            if (redLabel) redLabel.textContent = "Poor Quality (1–4)";
            if (orangeLabel) orangeLabel.textContent = "Average Quality (5–7)";
            if (greenLabel) greenLabel.textContent = "Excellent Quality (>7)";
        }

        const filteredData = rawData.filter(d => {
            const rowAge = d.Age_Group ? String(d.Age_Group).trim() : "";
            const rowGender = d.Gender ? String(d.Gender).trim() : "";

            const matchAge = (activeAge === "All" || activeAge === "All Ages" || rowAge === activeAge);
            const matchGender = (activeGender === "All" || rowGender.toLowerCase() === activeGender.toLowerCase());
            
            return matchAge && matchGender;
        });

        // Assign clean_sleep to filtered data
        filteredData.forEach(d => {
            if (isNegativeMetric) {
                if (d.stress_level >= 8) d.clean_sleep = "High Risk";
                else if (d.stress_level >= 5 && d.stress_level <= 7) d.clean_sleep = "Moderate";
                else d.clean_sleep = "Low Risk";
            } else {
                if (d.sleep_quality <= 4) d.clean_sleep = "High Risk";
                else if (d.sleep_quality >= 5 && d.sleep_quality <= 7) d.clean_sleep = "Moderate";
                else d.clean_sleep = "Optimal";
            }
        });

        const totalParticipants = filteredData.length;
        const hasData = totalParticipants > 0;

        const avgDevice = hasData ? (filteredData.reduce((sum, d) => sum + d[scatterYKey], 0) / totalParticipants).toFixed(2) : "0.00";
        const avgLifestyle = hasData ? (filteredData.reduce((sum, d) => sum + d[scatterXKey], 0) / totalParticipants).toFixed(2) : "0.00";
        const avgMental = hasData ? (filteredData.reduce((sum, d) => sum + d.mental_health_score, 0) / totalParticipants).toFixed(1) : "0.0";
        const avgAnxiety = hasData ? (filteredData.reduce((sum, d) => sum + d.weekly_anxiety_score, 0) / totalParticipants).toFixed(1) : "0.0";
        const avgDepression = hasData ? (filteredData.reduce((sum, d) => sum + d.weekly_depression_score, 0) / totalParticipants).toFixed(1) : "0.0";

        // COMPACT RISK CALCULATIONS FOR THE KPI ACCENT STRIPS
        let clrMental = "var(--risk-low)";
        if (+avgMental >= 61) clrMental = "var(--risk-high)";
        else if (+avgMental >= 41) clrMental = "var(--risk-moderate)";

        let clrAnxiety = "var(--risk-low)";
        if (+avgAnxiety >= 15) clrAnxiety = "var(--risk-high)";
        else if (+avgAnxiety >= 10) clrAnxiety = "var(--risk-moderate)";

        let clrDepression = "var(--risk-low)";
        if (+avgDepression >= 15) clrDepression = "var(--risk-high)";
        else if (+avgDepression >= 10) clrDepression = "var(--risk-moderate)";

        // Device/habit card: colour based on avg daily screen time
        // <4h = low (green), 4–6h = moderate (orange), >6h = high (red)
        let clrDevice = "var(--risk-low)";
        if (+avgDevice >= 6) clrDevice = "var(--risk-high)";
        else if (+avgDevice >= 4) clrDevice = "var(--risk-moderate)";

        const narrativeInsights = {
            "participants-card": `<strong>Demographic Sample Size:</strong> There are currently <strong>${totalParticipants} participants</strong> isolated that match current active demographic parameters.`,
            "device-card": `<strong>Active Analysis:</strong> This profile group averages <strong>${avgDevice} hours</strong> per day on <em>${scatterYLabel}</em>.`,
            "lifestyle-card": `<strong>Lifestyle Metric:</strong> The cohort baseline tracking shows an average score/duration of <strong>${avgLifestyle}</strong> for <em>${scatterXLabel}</em>.`,
            "mental-card": `<strong>Overall Wellbeing:</strong> The baseline Mental Health Score for this group is <strong>${avgMental}/100</strong>.`,
            "anxiety-card": `<strong>Anxiety Indicator:</strong> Averaging <strong>${avgAnxiety}/20</strong> on the self-reported anxiety index.`,
            "depression-card": `<strong>Clinical Mood Depths:</strong> This group displays an average score of <strong>${avgDepression}/20</strong> on the self-reported depression index.`
        };

        // RENDER SUMMARY ROW CARDS
        const cardsContainer = document.getElementById("stats-cards-container");
        if (cardsContainer) {
            cardsContainer.innerHTML = `
                <div class="metric-card" id="participants-card" style="border-top: 4px solid var(--border-active); padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:var(--border-active);">TOTAL PARTICIPANTS</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${totalParticipants}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Survey respondents</span>
                </div>
                <div class="metric-card" id="device-card" style="border-top: 4px solid ${clrDevice}; padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:${clrDevice};">SELECTED HABIT AVG</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${avgDevice}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Avg ${scatterYLabel}</span>
                </div>
                <div class="metric-card" id="lifestyle-card" style="border-top: 4px solid var(--clr-green); padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:var(--clr-green);">SELECTED LIFESTYLE AVG</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${avgLifestyle}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Avg ${scatterXLabel}</span>
                </div>
                <div class="metric-card" id="mental-card" style="border-top: 4px solid ${clrMental}; padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:${clrMental};">MENTAL HEALTH SCORE</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${avgMental}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Global Index (0–100)</span>
                </div>
                <div class="metric-card" id="anxiety-card" style="border-top: 4px solid ${clrAnxiety}; padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:${clrAnxiety};">AVG ANXIETY SCORE</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${avgAnxiety}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Anxiety Index (0–20)</span>
                </div>
                <div class="metric-card" id="depression-card" style="border-top: 4px solid ${clrDepression}; padding: 10px; min-height: 75px;">
                    <span class="card-title" style="font-size: var(--font-size-sm); font-weight:700; color:${clrDepression};">DEPRESSION SCORE</span>
                    <div class="card-value" style="font-size: 22px; margin: 2px 0; font-weight:800; color:var(--text-main);">${avgDepression}</div>
                    <span class="card-sub" style="font-size: 13px; font-weight:700; color:#334155;">Depression Index (0–20)</span>
                </div>
            `;
            
            if (activeNarrativeCardId) {
                const activeCard = document.getElementById(activeNarrativeCardId);
                if (activeCard) activeCard.style.backgroundColor = "var(--bg-card-active)";
                
                const textBox = document.getElementById("narrative-description-area");
                if (textBox) textBox.innerHTML = narrativeInsights[activeNarrativeCardId];
            }
            bindCardClickEvents(narrativeInsights);
        }

        // =========================================================
        // VISUAL 1: CONCENTRIC BLUE HUE SUNBURST WITH TOOLTIPS
        // =========================================================
        const columnContainer = document.getElementById("column-vis-container");
        
        if (hasData && columnContainer) {
            columnContainer.innerHTML = ""; 

            const deviceVals = filteredData.map(d => d[scatterYKey]).sort((a, b) => a - b);
            const devQ1 = deviceVals[Math.floor(deviceVals.length * 0.33)] ?? deviceVals[0] ?? 0;
            const devQ2 = deviceVals[Math.floor(deviceVals.length * 0.66)] ?? deviceVals[deviceVals.length - 1] ?? 1;

            const lifestyleVals = filteredData.map(d => d[scatterXKey]).sort((a, b) => a - b);
            const lifeQ1 = lifestyleVals[Math.floor(lifestyleVals.length * 0.33)] ?? lifestyleVals[0] ?? 0;
            const lifeQ2 = lifestyleVals[Math.floor(lifestyleVals.length * 0.66)] ?? lifestyleVals[lifestyleVals.length - 1] ?? 1;

            const hierarchyRoot = { name: "ROOT", children: [] };
            const ageMap = d3.group(filteredData, d => d.Age_Group.trim());

            for (const [age, ageRows] of ageMap) {
                const ageNode = { name: age, children: [] };

                // Ring 2 — Habit Tier (scatterY)
                const deviceMap = d3.group(ageRows, d => {
                    if (d[scatterYKey] <= devQ1) return "Low Avg";
                    if (d[scatterYKey] >= devQ2) return "High Avg";
                    return "Moderate Avg";
                });

                for (const [dev, devRows] of deviceMap) {
                    const devNode = { name: dev, children: [] };
                    devNode.ring_color = dev === "Low Avg" ? "var(--risk-low)"
                                       : dev === "High Avg" ? "var(--risk-high)"
                                       : "var(--risk-moderate)";
                    devNode.avg_habit = d3.mean(devRows, d => +d[scatterYKey]);

                    // Ring 3 (leaf) — Lifestyle Tier (scatterX)
                    const lifestyleMap = d3.group(devRows, d => {
                        if (d[scatterXKey] <= lifeQ1) return "Low Avg";
                        if (d[scatterXKey] >= lifeQ2) return "High Avg";
                        return "Moderate Avg";
                    });

                    for (const [life, lifeRows] of lifestyleMap) {
                        const count = lifeRows.length;
                        const avgSleepQuality  = d3.mean(lifeRows, d => d.sleep_quality);
                        const avgMentalScore   = d3.mean(lifeRows, d => d.mental_health_score);
                        const avgHabit         = d3.mean(lifeRows, d => +d[scatterYKey]);
                        const avgLifestyle     = d3.mean(lifeRows, d => +d[scatterXKey]);

                        const lifeRingColor = life === "Low Avg" ? "var(--risk-low)"
                                            : life === "High Avg" ? "var(--risk-high)"
                                            : "var(--risk-moderate)";

                        let barColor = "var(--risk-moderate)";
                        if (avgMentalScore >= 61) barColor = "var(--risk-high)";
                        else if (avgMentalScore <= 40) barColor = "var(--risk-low)";

                        devNode.children.push({
                            name: life,
                            value: count,
                            cohort_count: count,
                            avg_sleep_quality: avgSleepQuality,
                            avg_mental_score: avgMentalScore,
                            avg_habit: avgHabit,
                            avg_lifestyle: avgLifestyle,
                            ring_color: lifeRingColor,
                            color_status: barColor
                        });
                    }
                    ageNode.children.push(devNode);
                }
                hierarchyRoot.children.push(ageNode);
            }

            const containerWidth = columnContainer.getBoundingClientRect().width || 1200;
            const width = Math.min(containerWidth - 40, 1100);
            const height = Math.round(width * 0.82);
            const radius = Math.min(width, height) / 2.45;

            const rootNode = d3.hierarchy(hierarchyRoot)
                .sum(d => d.children ? 0 : (d.value || 0))
                .sort((a, b) => b.value - a.value);

            d3.partition().size([2 * Math.PI, radius])(rootNode);

            const arcCalculator = d3.arc()
                .startAngle(d => d.x0)
                .endAngle(d => d.x1)
                .innerRadius(d => d.y0)
                .outerRadius(d => d.y1 - 3);

            const outerBarCalculator = d3.arc()
                .startAngle(d => d.x0 + 0.01)
                .endAngle(d => d.x1 - 0.01)
                .innerRadius(d => d.y1 + 3)
                .outerRadius(d => {
                    const barLength = (d.data.avg_mental_score / 100) * 60;
                    return d.y1 + 3 + barLength;
                });

            const svg = d3.select("#column-vis-container")
                .append("svg")
                .attr("width", "100%")
                .attr("height", height)
                .attr("viewBox", `-${width/2} -${height/2} ${width} ${height}`)
                .attr("style", "overflow: visible; display: block;")
                .append("g");

            // ── Single blue hue, opacity reduces per ring depth ─────────
            // Ring 1 = deep blue (0.85), Ring 2 = mid blue (0.55), Ring 3 = light blue (0.30)
            const ringBlue = "#3b82f6";  // edit --age-ring-blue in CSS to change
            const ringOpacity = { 1: 0.85, 2: 0.55, 3: 0.30 };

            // ageColorMap still needed for legend swatches — keep age colours for legend only
            const cssVars = getComputedStyle(document.documentElement);
            const ageColorPalette = [
                cssVars.getPropertyValue('--age-13-20').trim(),
                cssVars.getPropertyValue('--age-21-30').trim(),
                cssVars.getPropertyValue('--age-31-40').trim(),
                cssVars.getPropertyValue('--age-41-50').trim(),
                cssVars.getPropertyValue('--age-51-60').trim(),
                cssVars.getPropertyValue('--age-61-65').trim(),
            ];
            const ageNames = [...new Set(filteredData.map(d => d.Age_Group.trim()))].sort();
            const ageColorMap = {};
            ageNames.forEach((age, i) => { ageColorMap[age] = ageColorPalette[i % ageColorPalette.length]; });

            // nodeColor now returns ringBlue for all depths (opacity handled separately)
            function nodeColor(d) { return ringBlue; }

            // ── Ring 1: Age arcs ────────────────────────────────────────
            svg.selectAll(".age-arc")
                .data(rootNode.descendants().filter(d => d.depth === 1))
                .enter()
                .append("path")
                .attr("class", "age-arc concentric-ring-segment")
                .attr("d", arcCalculator)
                .attr("fill", ringBlue)
                .attr("stroke", "var(--bg-page)")
                .attr("stroke-width", 1.5)
                .attr("opacity", 0)
                .style("cursor", "pointer")
                .transition().duration(900).delay(100)
                .attr("opacity", ringOpacity[1]);

            // ── Rings 2–4: Habit / Lifestyle / Sleep Quality arcs ──────
            svg.selectAll(".inner-arc")
                .data(rootNode.descendants().filter(d => d.depth >= 2 && d.depth <= 3))
                .enter()
                .append("path")
                .attr("class", "inner-arc concentric-ring-segment")
                .attr("d", arcCalculator)
                .attr("fill", d => d.data.ring_color || "var(--risk-moderate)")
                .attr("stroke", "var(--bg-page)")
                .attr("stroke-width", 1)
                .attr("fill-opacity", d => d.depth === 2 ? 0.30 : 0.18)  // fade out with depth
                .attr("opacity", 0)
                .style("cursor", "pointer")
                .transition().duration(900).delay(d => d.depth * 200)
                .attr("opacity", 1);

            // ── Curved arc text via textPath ────────────────────────────
            const defs = svg.append("defs");

            const labelData = rootNode.descendants().filter(d =>
                d.depth >= 1 && d.depth <= 3 && (d.x1 - d.x0) > 0.06
            );

            // Use the mid-radius of each ring for the text arc
            labelData.forEach((d, i) => {
                const r = (d.y0 + d.y1) / 2;
                const spanAngle = d.x1 - d.x0;
                const midAngle  = (d.x0 + d.x1) / 2 - Math.PI / 2;

                // Full or near-full circle (single segment after filter) — use a partial arc instead
                const isFullCircle = spanAngle >= Math.PI * 1.9;

                let pathD;
                if (isFullCircle) {
                    // Draw a 180° arc so textPath has a valid path to follow
                    const sa = -Math.PI / 2;
                    const ea =  Math.PI / 2;
                    const x1 = r * Math.cos(sa), y1 = r * Math.sin(sa);
                    const x2 = r * Math.cos(ea), y2 = r * Math.sin(ea);
                    pathD = `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2}`;
                } else {
                    const startAngle = d.x0 - Math.PI / 2;
                    const endAngle   = d.x1 - Math.PI / 2;
                    const flip = midAngle > 0 && midAngle < Math.PI;
                    const sa = flip ? endAngle   : startAngle;
                    const ea = flip ? startAngle : endAngle;
                    const x1 = r * Math.cos(sa), y1 = r * Math.sin(sa);
                    const x2 = r * Math.cos(ea), y2 = r * Math.sin(ea);
                    const largeArc = Math.abs(ea - sa) > Math.PI ? 1 : 0;
                    const sweep = flip ? 0 : 1;
                    pathD = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} ${sweep} ${x2} ${y2}`;
                }

                defs.append("path")
                    .attr("id", `arc-label-${i}`)
                    .attr("d", pathD)
                    .attr("fill", "none");

                d.__arcLabelId__ = `arc-label-${i}`;
            });

            // Render curved text labels — show participant count (value), not tier name
            labelData.forEach(d => {
                const arcSpan = (d.x1 - d.x0) * ((d.y0 + d.y1) / 2);
                if (arcSpan < 12) return; // skip segments too small to label

                // Show participant count for all rings
                const label = d.value ? d.value.toLocaleString() : "";
                if (!label) return;

                const fontSize = d.depth === 1 ? 22 : d.depth === 2 ? 16 : 12;
                const fillColor = d.depth === 1 ? "var(--bg-page)" : "#1e3a5f";

                svg.append("text")
                    .attr("class", "curved-arc-label ring-value-label")
                    .style("font-size", `${fontSize}px`)
                    .style("font-weight", "800")
                    .style("fill", fillColor)
                    .style("pointer-events", "none")
                    .append("textPath")
                    .attr("href", `#${d.__arcLabelId__}`)
                    .attr("startOffset", "50%")
                    .attr("text-anchor", "middle")
                    .text(label);
            });

            // ── Outer bars — length = avg lifestyle value, colour = mental health risk ──
            // ── Outer bars — length = avg sleep quality (1–10), colour = mental health risk ──
            const leafNodes = rootNode.descendants().filter(d => d.depth === 3);
            const sleepBarScale = d3.scaleLinear().domain([1, 10]).range([4, 65]);

            svg.selectAll(".radial-outcome-bar")
                .data(leafNodes)
                .enter()
                .append("path")
                .attr("class", "radial-outcome-bar")
                .attr("d", d => d3.arc()
                    .startAngle(d.x0 + 0.01)
                    .endAngle(d.x1 - 0.01)
                    .innerRadius(d.y1 + 3)
                    .outerRadius(d.y1 + 3 + sleepBarScale(d.data.avg_sleep_quality || 5))(d))
                .attr("fill", d => d.data.color_status)
                .attr("stroke", "var(--bg-page)")
                .attr("stroke-width", "0.8")
                .attr("opacity", 0)
                .style("cursor", "pointer")
                .transition().duration(1000).delay(1100)
                .attr("opacity", 0.95);

            // ── Score numbers on outer bars ─────────────────────────────
            svg.selectAll(".radial-bar-score-text")
                .data(leafNodes.filter(d => (d.x1 - d.x0) > 0.04))
                .enter()
                .append("text")
                .attr("class", "radial-bar-score-text")
                .attr("transform", d => {
                    const mid = (d.x0 + d.x1) / 2;
                    let rot = (mid * 180 / Math.PI) - 90;
                    const barLen = sleepBarScale(d.data.avg_sleep_quality || 5);
                    const r = d.y1 + 18 + barLen;
                    if (rot > 90 && rot < 270) return `rotate(${rot}) translate(${r},0) rotate(180)`;
                    return `rotate(${rot}) translate(${r},0)`;
                })
                .attr("dy", "0.35em")
                .attr("text-anchor", "middle")
                .style("font-size", "18px")
                .style("font-weight", "800")
                .style("fill", d => d.data.color_status)
                .style("pointer-events", "none")
                .text(d => parseFloat(d.data.avg_mental_score).toFixed(0));

            // ── Centre label ────────────────────────────────────────────
            svg.append("circle").attr("r", 22).attr("fill", "var(--bg-page)").attr("stroke", "var(--border-light)").attr("stroke-width", "1.5");
            svg.append("text").attr("text-anchor", "middle").attr("dy", "-0.3em").style("font-size", "11px").style("font-weight", "800").style("fill", "var(--text-main)").text("ALL");
            svg.append("text").attr("text-anchor", "middle").attr("dy", "1em").style("font-size", "11px").style("font-weight", "800").style("fill", "var(--text-main)").text("DATA");


            // =========================================================
            // NETWORK FOCUS: Click-to-highlight full ancestor+descendant chain
            // =========================================================
            let activeFocusNode = null;

            function getNetworkSet(node) {
                // Collect all ancestors (walk up) and all descendants (walk down)
                const network = new Set();
                // Ancestors
                let cursor = node;
                while (cursor) { network.add(cursor); cursor = cursor.parent; }
                // Descendants
                node.descendants().forEach(d => network.add(d));
                return network;
            }

            function buildTooltipHTML(node, pinned) {
                const ringLabels = ["", "Age Group", scatterYLabel, scatterXLabel];
                const ringLabel = ringLabels[node.depth] || "Segment";
                const pinText = pinned ? `<span style="float:right; font-size:10px; color:#94a3b8; margin-left:8px;">📌 pinned</span>` : "";

                const breadcrumb = [];
                let cur = node;
                while (cur.depth > 0) {
                    let name = cur.data.name;
                    if (cur.depth === 2) name = `${name} ${scatterYLabel}`;
                    else if (cur.depth === 3) name = `${name} ${scatterXLabel}`;
                    breadcrumb.unshift(name);
                    cur = cur.parent;
                }

                const hasScore = node.depth === 3 && node.data.avg_mental_score != null;
                const hasSleep = node.depth === 3 && node.data.avg_sleep_quality != null;
                const hasHabit = node.depth >= 2 && node.data.avg_habit != null;
                const hasLife  = node.depth === 3 && node.data.avg_lifestyle != null;

                let riskBadge = "";
                if (hasScore) {
                    const score = parseFloat(node.data.avg_mental_score);
                    const riskColor = score >= 61 ? "var(--risk-high)" : score <= 40 ? "var(--risk-low)" : "var(--risk-moderate)";
                    const riskLabel = score >= 61 ? "High Distress" : score <= 40 ? "Low Risk / Optimal" : "Moderate Risk";
                    const sleepVal   = hasSleep ? `<div style="font-size:12px; color:#94a3b8; margin-top:3px;">Avg Sleep Quality: <strong style="color:#fff;">${parseFloat(node.data.avg_sleep_quality).toFixed(1)}/10</strong></div>` : "";
                    const habitVal   = hasHabit ? `<div style="font-size:12px; color:#94a3b8; margin-top:3px;">Avg ${scatterYLabel}: <strong style="color:#fff;">${parseFloat(node.data.avg_habit).toFixed(1)}</strong></div>` : "";
                    const lifeVal    = hasLife  ? `<div style="font-size:12px; color:#94a3b8; margin-top:3px;">Avg ${scatterXLabel}: <strong style="color:#fff;">${parseFloat(node.data.avg_lifestyle).toFixed(1)}</strong></div>` : "";
                    riskBadge = `
                        <div style="margin-top:8px; padding:6px 8px; background:rgba(255,255,255,0.06); border-left:3px solid ${riskColor}; border-radius:3px;">
                            <div style="color:${riskColor}; font-weight:800; font-size:13px;">${score.toFixed(1)} / 100 — ${riskLabel}</div>
                            <div style="color:#94a3b8; font-size:11px; margin-top:1px;">Avg Mental Health Index</div>
                            ${habitVal}${lifeVal}${sleepVal}
                        </div>`;
                } else if (hasHabit) {
                    // For Ring 2 nodes (habit tier only, no lifestyle yet)
                    riskBadge = `
                        <div style="margin-top:8px; padding:6px 8px; background:rgba(255,255,255,0.06); border-left:3px solid #94a3b8; border-radius:3px;">
                            <div style="font-size:12px; color:#94a3b8;">Avg ${scatterYLabel}: <strong style="color:#fff;">${parseFloat(node.data.avg_habit).toFixed(1)}</strong></div>
                        </div>`;
                }

                return `
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
                        <span style="font-weight:800; font-size:11px; color:#a78bfa; letter-spacing:1px;">${ringLabel.toUpperCase()}</span>
                        ${pinText}
                    </div>
                    <div style="font-size:13px; font-weight:700; color:#fff; margin-bottom:6px; line-height:1.4;">
                        ${breadcrumb.join(" → ")}
                    </div>
                    <div style="font-size:13px; color:#cbd5e1;">
                        <strong style="color:#fff;">${node.value.toLocaleString()}</strong> participants
                        ${node.depth < 3 && node.children ? `<span style="color:#94a3b8; font-size:11px;"> across ${node.children.length} sub-groups</span>` : ""}
                    </div>
                    ${riskBadge}
                    <div style="margin-top:8px; font-size:10px; color:#64748b; border-top:1px solid rgba(255,255,255,0.08); padding-top:6px;">
                        ${pinned ? "Click same segment or background to unpin" : "Click to pin · hover other segments to explore"}
                    </div>`;
            }

            function applyFocus(clickedNode, pinned) {
                const network = getNetworkSet(clickedNode);
                const TRANSITION_MS = 380;

                svg.selectAll(".concentric-ring-segment")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", d => network.has(d) ? (ringOpacity[d.depth] || 0.85) : 0.06)
                    .attr("stroke-width", d => network.has(d) ? (d.depth === 1 ? 2 : 1.5) : 0.5);

                svg.selectAll(".radial-outcome-bar")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", d => network.has(d) ? 0.95 : 0.05);

                svg.selectAll(".radial-bar-score-text")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", d => network.has(d) ? 1 : 0);

                svg.selectAll(".ring-value-label")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", 1);  // always visible, even when dimmed

                customTooltip
                    .style("display", "block").style("opacity", 1)
                    .style("position", "fixed")
                    .style("left", "auto").style("right", "24px").style("top", "50%")
                    .style("transform", "translateY(-50%)")
                    .style("max-width", "260px")
                    ; setTooltipHTML(buildTooltipHTML(clickedNode, pinned));
            }

            function resetFocus() {
                const TRANSITION_MS = 400;
                svg.selectAll(".age-arc")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", ringOpacity[1]);
                svg.selectAll(".inner-arc")
                    .transition().duration(TRANSITION_MS)
                    .attr("opacity", 1);
                svg.selectAll(".radial-outcome-bar")
                    .transition().duration(TRANSITION_MS).attr("opacity", 0.95);
                svg.selectAll(".radial-bar-score-text")
                    .transition().duration(TRANSITION_MS).attr("opacity", 1);
                svg.selectAll(".ring-value-label")
                    .transition().duration(TRANSITION_MS).attr("opacity", 1);
                customTooltip.style("display", "none");
                activeFocusNode = null;
            }

            // Hover — preview tooltip (only when nothing is pinned)
            svg.selectAll(".concentric-ring-segment, .radial-outcome-bar")
                .on("mouseover", function(event, d) {
                    if (activeFocusNode) return; // don't override pinned state
                    customTooltip
                        .style("display", "block").style("opacity", 1)
                        .style("position", "fixed")
                        .style("left", (event.clientX + 16) + "px").style("right", "auto")
                        .style("top", (event.clientY - 12) + "px")
                        .style("transform", "none")
                        .style("max-width", "260px")
                        ; setTooltipHTML(buildTooltipHTML(d, false));
                })
                .on("mousemove", function(event) {
                    if (activeFocusNode) return;
                    customTooltip
                        .style("left", (event.clientX + 16) + "px")
                        .style("top", (event.clientY - 12) + "px");
                })
                .on("mouseout", function() {
                    if (activeFocusNode) return;
                    customTooltip.style("display", "none");
                });

            // Click — pin/unpin tooltip and apply focus
            svg.selectAll(".concentric-ring-segment, .radial-outcome-bar")
                .on("click", function(event, d) {
                    event.stopPropagation();
                    if (activeFocusNode === d) {
                        resetFocus();
                        svg.selectAll("g").last().transition().duration(400)
                            .style("transform", "scale(1)").style("transform-origin", "center center");
                        return;
                    }
                    activeFocusNode = d;
                    applyFocus(d, true);
                    svg.selectAll("g").last().transition().duration(400)
                        .style("transform", "scale(1.08)").style("transform-origin", "center center");
                });

            // Click background to unpin
            d3.select(columnContainer).select("svg")
                .on("click", function(event) {
                    if (event.target.tagName === "path" || event.target.tagName === "circle") return;
                    resetFocus();
                    svg.selectAll("g").last().transition().duration(400)
                        .style("transform", "scale(1)").style("transform-origin", "center center");
                });

            // ── TOP LEGEND: Pathway Sequence + Mental Health Score ──────
            const existingTopLegend = document.getElementById("radial-top-legend");
            if (existingTopLegend) existingTopLegend.innerHTML = "";
            const topLegend = document.getElementById("radial-top-legend");
            topLegend.style.width = "100%";
            topLegend.style.padding = "12px 0 16px 0";
            topLegend.style.display = "flex";
            topLegend.style.flexWrap = "wrap";
            topLegend.style.gap = "12px";
            topLegend.style.borderBottom = "1px solid var(--border-light)";
            topLegend.style.marginBottom = "8px";

            topLegend.innerHTML = `
                <div style="width:100%; font-size:16px; font-weight:800; color:var(--clr-purple); letter-spacing:0.5px;">
                    PATHWAY SEQUENCE:
                    <span style="font-weight:600; color:var(--text-muted);">Centre → Age Group → ${scatterYLabel} Tier → ${scatterXLabel} Tier → Bars (length = avg sleep quality · colour = mental health risk)</span>
                </div>
                <div style="width:100%; display:flex; flex-wrap:wrap; gap:14px; align-items:center; padding-top:8px;">
                    <span style="font-size:16px; font-weight:800; color:var(--text-muted);">MENTAL HEALTH SCORE (COHORT AVG):</span>
                    <div style="display:flex; align-items:center; gap:6px; font-size:16px; font-weight:700; color:var(--risk-low);">
                        <span style="width:14px; height:14px; background-color:var(--risk-low); border-radius:3px; display:inline-block;"></span> Low (≤40)
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; font-size:16px; font-weight:700; color:var(--risk-moderate);">
                        <span style="width:14px; height:14px; background-color:var(--risk-moderate); border-radius:3px; display:inline-block;"></span> Moderate (41–60)
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; font-size:16px; font-weight:700; color:var(--risk-high);">
                        <span style="width:14px; height:14px; background-color:var(--risk-high); border-radius:3px; display:inline-block;"></span> High (≥61)
                    </div>
                </div>
            `;

            // ── BOTTOM LEGEND: Ring 1/2/3 labels ───────────────────────
            const existingLegend = document.getElementById("radial-hierarchy-legend-box");
            if (existingLegend) existingLegend.remove();

            const customLegendBox = document.createElement("div");
            customLegendBox.id = "radial-hierarchy-legend-box";
            customLegendBox.style.width = "100%";
            customLegendBox.style.marginTop = "20px";
            customLegendBox.style.display = "flex";
            customLegendBox.style.flexWrap = "wrap";
            customLegendBox.style.gap = "4px";
            customLegendBox.style.padding = "14px 0 0 0";
            customLegendBox.style.borderTop = "1px solid var(--border-light)";

            // Ring legends — blue swatches at each ring's opacity, all on one line
            const ring1Swatch = `<span style="width:16px; height:16px; background-color:${ringBlue}; border-radius:3px; display:inline-block; opacity:${ringOpacity[1]}; flex-shrink:0;"></span>`;
            const ring2Swatch = `<span style="width:16px; height:16px; background-color:${ringBlue}; border-radius:3px; display:inline-block; opacity:${ringOpacity[2]}; flex-shrink:0;"></span>`;
            const ring3Swatch = `<span style="width:16px; height:16px; background-color:${ringBlue}; border-radius:3px; display:inline-block; opacity:${ringOpacity[3]}; flex-shrink:0;"></span>`;

            customLegendBox.innerHTML = `
                <div style="width:100%; display:flex; flex-wrap:wrap; gap:20px; align-items:center; padding:8px 0; border-top:1px solid var(--border-light);">
                    <div style="display:flex; align-items:center; gap:8px;">
                        ${ring1Swatch}
                        <span style="font-size:13px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">Ring 1 — Age Group</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:13px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">Ring 2 — ${scatterYLabel}:</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-low);"><span style="width:12px;height:12px;background:var(--risk-low);border-radius:2px;opacity:0.30;display:inline-block;"></span> Low Avg</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-moderate);"><span style="width:12px;height:12px;background:var(--risk-moderate);border-radius:2px;opacity:0.30;display:inline-block;"></span> Moderate Avg</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-high);"><span style="width:12px;height:12px;background:var(--risk-high);border-radius:2px;opacity:0.30;display:inline-block;"></span> High Avg</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:13px; font-weight:800; color:var(--text-muted); text-transform:uppercase;">Ring 3 — ${scatterXLabel}:</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-low);"><span style="width:12px;height:12px;background:var(--risk-low);border-radius:2px;opacity:0.18;display:inline-block;"></span> Low Avg</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-moderate);"><span style="width:12px;height:12px;background:var(--risk-moderate);border-radius:2px;opacity:0.18;display:inline-block;"></span> Moderate Avg</span>
                        <span style="display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:var(--risk-high);"><span style="width:12px;height:12px;background:var(--risk-high);border-radius:2px;opacity:0.18;display:inline-block;"></span> High Avg</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; padding-left:12px; border-left:2px solid var(--border-light);">
                        <span style="font-size:13px; font-weight:700; color:var(--text-muted);">Bars: <em>length</em> = avg sleep quality (1–10)</span>
                    </div>
                </div>
            `;

            columnContainer.after(customLegendBox);
        }

        // ── DYNAMIC KEY INSIGHT ────────────────────────────────────────
        const insightEl = document.getElementById("insight-text");
        if (insightEl && hasData) {
            const ageLabel    = (activeAge === "All" || activeAge === "All Ages") ? "all age groups" : `the ${activeAge} age group`;
            const genderLabel = (activeGender === "All" || activeGender === "All Ages" || activeGender === "All Genders") ? "" : ` (${activeGender.toLowerCase()})`;
            const mentalRisk  = +avgMental >= 61 ? "high distress" : +avgMental <= 40 ? "low risk" : "moderate distress";
            const mentalColor = +avgMental >= 61 ? "#f87171" : +avgMental <= 40 ? "#4ade80" : "#fb923c";
            const habitHigh   = parseFloat(avgDevice) > parseFloat((rawData.reduce((s,d) => s + d[scatterYKey], 0) / rawData.length).toFixed(2));
            const lifeHigh    = parseFloat(avgLifestyle) > parseFloat((rawData.reduce((s,d) => s + d[scatterXKey], 0) / rawData.length).toFixed(2));
            const habitWord   = habitHigh ? "above average" : "below average";
            const lifeWord    = lifeHigh  ? "above average" : "below average";
            const avgSleep    = hasData ? (filteredData.reduce((s,d) => s + d.sleep_quality, 0) / totalParticipants).toFixed(1) : "–";
            const sleepLabel  = +avgSleep >= 7 ? "good" : +avgSleep >= 5 ? "fair" : "poor";

            insightEl.innerHTML = `Among <strong style="color:#e2e8f0;">${totalParticipants.toLocaleString()} participants</strong> in 
            <strong style="color:#e2e8f0;">${ageLabel}${genderLabel}</strong>, 
            ${scatterYLabel} is <strong style="color:#e2e8f0;">${habitWord}</strong> (avg ${avgDevice}) 
            and ${scatterXLabel} is <strong style="color:#e2e8f0;">${lifeWord}</strong> (avg ${avgLifestyle}). 
            Sleep quality is <strong style="color:#e2e8f0;">${sleepLabel}</strong> (avg ${avgSleep}/10), 
            and the group's overall mental health score of 
            <strong style="color:${mentalColor};">${avgMental}/100</strong> places them in the 
            <strong style="color:${mentalColor};">${mentalRisk}</strong> category.`;
        }
        // =========================================================
        const activeColorDomain = isNegativeMetric ? ["High Risk", "Moderate", "Low Risk"] : ["High Risk", "Moderate", "Optimal"];

        // Add jitter to reduce overplotting
        const jitterAmount = 0.08; // Slight random offset
        const jitteredData = filteredData.map(d => {
            const jittered = { ...d };
            jittered[scatterXKey] = +d[scatterXKey] + (Math.random() - 0.5) * jitterAmount;
            jittered[scatterYKey] = +d[scatterYKey] + (Math.random() - 0.5) * jitterAmount;
            return jittered;
        });

        // Dynamic bubble size — fewer points = bigger, more points = smaller
        const n = jitteredData.length;
        const minR = n > 800 ? 1.5 : n > 400 ? 2.5 : n > 200 ? 4 : n > 100 ? 5.5 : 7;
        const maxR = n > 800 ? 8   : n > 400 ? 11  : n > 200 ? 14 : n > 100 ? 17  : 22;

        const scatterPlot = Plot.plot({
            grid: true,
            width: 1350, 
            height: 480,
            style: { background: "transparent", color: "var(--text-main)", fontSize: "14px", fontWeight: "600" },
            x: { 
                label: `${scatterXLabel} →`,
                tickFormat: "d",
                ticks: 8
            },
            y: { 
                label: `↑ ${scatterYLabel}`,
                tickFormat: "d",
                ticks: 6
            },
            color: { domain: activeColorDomain, range: ["var(--risk-high)", "var(--risk-moderate)", "var(--risk-low)"] },
            r: { domain: [0, 100], range: [minR, maxR] },
            marks: [
                Plot.dot(jitteredData, {
                    x: d => d[scatterXKey],
                    y: d => d[scatterYKey],
                    stroke: "clean_sleep", 
                    fill: "clean_sleep",   
                    fillOpacity: 0.35,        
                    r: d => d.mental_health_score ? +d.mental_health_score : 50,  
                    tip: false 
                })
            ]
        });

        const scatterContainer = document.getElementById("vis-container");
        if (scatterContainer) {
            scatterContainer.innerHTML = ""; 
            scatterContainer.__lockedCircle__ = null; 
            scatterPlot.style.opacity = "0";
            scatterPlot.style.transition = "opacity 0.9s ease";
            scatterContainer.append(scatterPlot);
            requestAnimationFrame(() => { scatterPlot.style.opacity = "1"; });

            // ── AGE SWEEP ANIMATION (only when All Ages selected) ──────
            const ageGroups = ["13-20", "21-30", "31-40", "41-50", "51-60", "61-65"];
            const ageColors = {
                "13-20": "var(--age-13-20)", "21-30": "var(--age-21-30)",
                "31-40": "var(--age-31-40)", "41-50": "var(--age-41-50)",
                "51-60": "var(--age-51-60)", "61-65": "var(--age-61-65)"
            };

            // Remove old animation bar if exists
            const oldBar = document.getElementById("age-sweep-bar");
            if (oldBar) oldBar.remove();

            if (activeAge === "All" || activeAge === "All Ages") {
                let sweepIndex = 0;
                let sweepInterval = null;
                let isPlaying = false;

                const sweepBar = document.createElement("div");
                sweepBar.id = "age-sweep-bar";
                sweepBar.style.cssText = `
                    display: flex; align-items: center; gap: 12px;
                    margin-top: 10px; padding: 10px 16px;
                    background: var(--bg-card-hover);
                    border-radius: 6px; border: 1px solid var(--border-light);
                    flex-wrap: wrap;
                `;

                const playBtn = document.createElement("button");
                playBtn.id = "sweep-play-btn";
                playBtn.innerHTML = "▶ Play Age Sweep";
                playBtn.style.cssText = `
                    background: var(--clr-purple); color: #fff;
                    border: none; border-radius: 20px;
                    padding: 7px 18px; font-size: 13px; font-weight: 700;
                    cursor: pointer; white-space: nowrap;
                    transition: background 0.2s;
                `;

                const agePillsDiv = document.createElement("div");
                agePillsDiv.style.cssText = "display:flex; gap:6px; flex-wrap:wrap; align-items:center;";

                ageGroups.forEach((age, i) => {
                    const pill = document.createElement("span");
                    pill.id = `sweep-pill-${i}`;
                    pill.textContent = age;
                    pill.style.cssText = `
                        padding: 4px 10px; border-radius: 12px; font-size: 12px;
                        font-weight: 700; border: 2px solid var(--border-light);
                        color: var(--text-muted); background: transparent;
                        transition: all 0.3s;
                    `;
                    agePillsDiv.appendChild(pill);
                });

                const labelDiv = document.createElement("span");
                labelDiv.style.cssText = "font-size:12px; color:var(--text-muted); font-style:italic; margin-left:4px;";
                labelDiv.textContent = "Animate through age groups";

                sweepBar.appendChild(playBtn);
                sweepBar.appendChild(agePillsDiv);
                sweepBar.appendChild(labelDiv);
                scatterContainer.appendChild(sweepBar);

                const visitedAges = new Set();

                function highlightAge(idx) {
                    ageGroups.forEach((_, i) => {
                        const pill = document.getElementById(`sweep-pill-${i}`);
                        if (!pill) return;
                        if (i === idx) {
                            // Current — green
                            pill.style.background = "#16a34a";
                            pill.style.color = "#fff";
                            pill.style.borderColor = "#16a34a";
                            pill.style.transform = "scale(1.12)";
                            pill.style.boxShadow = "0 0 8px rgba(22,163,74,0.5)";
                        } else if (i < idx) {
                            // Past — solid grey
                            pill.style.background = "#94a3b8";
                            pill.style.color = "#fff";
                            pill.style.borderColor = "#94a3b8";
                            pill.style.transform = "scale(1)";
                            pill.style.boxShadow = "none";
                        } else {
                            // Upcoming — outline only
                            pill.style.background = "transparent";
                            pill.style.color = "#94a3b8";
                            pill.style.borderColor = "#cbd5e1";
                            pill.style.transform = "scale(1)";
                            pill.style.boxShadow = "none";
                        }
                    });

                    visitedAges.add(idx);
                    const currentAge = ageGroups[idx];
                    labelDiv.textContent = `Showing: ${currentAge} years`;

                    d3.select(scatterContainer).select("svg").selectAll("circle")
                        .transition().duration(300)
                        .style("opacity", function() {
                            const datum = this.__plotDatum__;
                            if (!datum) return 0;
                            const age = datum.Age_Group && datum.Age_Group.trim();
                            return age === currentAge ? 1 : 0;
                        })
                        .attr("r", function() {
                            const datum = this.__plotDatum__;
                            if (!datum) return minR;
                            const age = datum.Age_Group && datum.Age_Group.trim();
                            const score = datum.mental_health_score ? +datum.mental_health_score : 50;
                            const baseR = minR + (score / 100) * (maxR - minR);
                            const ageIdx = ageGroups.indexOf(age);
                            if (age === currentAge) return Math.min(baseR * 1.8, maxR * 2);
                            if (visitedAges.has(ageIdx)) return Math.min(baseR * 1.8, maxR * 2);
                            return baseR * 0.7;
                        });
                }

                function resetAllDots() {
                    visitedAges.clear();
                    d3.select(scatterContainer).select("svg").selectAll("circle")
                        .transition().duration(400)
                        .style("opacity", 1)
                        .attr("r", function() {
                            const datum = this.__plotDatum__;
                            if (!datum) return minR;
                            const score = datum.mental_health_score ? +datum.mental_health_score : 50;
                            return minR + (score / 100) * (maxR - minR);
                        });
                    ageGroups.forEach((_, i) => {
                        const pill = document.getElementById(`sweep-pill-${i}`);
                        if (!pill) return;
                        pill.style.background = "transparent";
                        pill.style.color = "var(--text-muted)";
                        pill.style.borderColor = "var(--border-light)";
                        pill.style.transform = "scale(1)";
                        pill.style.boxShadow = "none";
                    });
                    labelDiv.textContent = "Animate through age groups";
                }

                playBtn.addEventListener("click", () => {
                    if (isPlaying) {
                        // Pause — hold current state, don't reset
                        clearInterval(sweepInterval);
                        isPlaying = false;
                        playBtn.innerHTML = "▶ Resume";
                        playBtn.style.background = "var(--clr-purple)";
                        // Don't call resetAllDots() — stay on current age
                    } else {
                        // Play or Resume
                        isPlaying = true;
                        playBtn.innerHTML = "⏸ Pause";
                        playBtn.style.background = "var(--risk-moderate)";
                        // If starting fresh (not resuming), start from 0
                        if (playBtn._wasPaused) {
                            // Resume from current sweepIndex
                            playBtn._wasPaused = false;
                        } else {
                            visitedAges.clear();
                            sweepIndex = 0;
                            highlightAge(sweepIndex);
                        }
                        sweepInterval = setInterval(() => {
                            sweepIndex = (sweepIndex + 1) % ageGroups.length;
                            highlightAge(sweepIndex);
                            // Auto-stop after one full cycle
                            if (sweepIndex === ageGroups.length - 1) {
                                setTimeout(() => {
                                    clearInterval(sweepInterval);
                                    isPlaying = false;
                                    playBtn.innerHTML = "▶ Play Age Sweep";
                                    playBtn.style.background = "var(--clr-purple)";
                                    playBtn._wasPaused = false;
                                    resetAllDots();
                                }, 1800);
                            }
                        }, 1800);
                    }
                    playBtn._wasPaused = !isPlaying;
                });
            }

            // INITIALIZE THE INSIGHT CONSOLE FOOTPRINT BELOW THE SCATTER
            let explanationBox = d3.select("#scatter-explanation-console");
            if (explanationBox.empty()) {
                explanationBox = d3.select(scatterContainer)
                    .append("div")
                    .attr("id", "scatter-explanation-console")
                    .style("margin-top", "12px")
                    .style("padding", "14px 18px")
                    .style("min-height", "50px")
                    .style("background-color", "var(--bg-card-hover)")
                    .style("border-radius", "6px")
                    .style("border", "none")
                    .style("font-size", "14px")
                    .style("font-weight", "500")
                    .style("color", "#334155")
                    .style("line-height", "1.7");
                explanationBox.html(`<em>💡 Click any data point circle to lock that participant's clinical log here. Click another dot to switch.</em>`);
            }

            function generateInsightHTML(d) {
                return `
                    <strong>Selected Participant Log:</strong> Demographics: <strong>${d.Age_Group} (${d.Gender})</strong> 
                    ➔ Checked Metrics: <strong>${scatterYLabel}</strong>: <code>${d[scatterYKey]}h</code> | 
                    <strong>${scatterXLabel}</strong>: <code>${d[scatterXKey]}</code> 
                    ➔ Clinical Indicators: <strong>Mental Health Index</strong>: <span style="color:var(--risk-high); font-weight:700;">${d.mental_health_score}/100</span> | 
                    <strong>Anxiety (Index)</strong>: <code>${d.weekly_anxiety_score}/20</code> | 
                    <strong>Depression (Index)</strong>: <code>${d.weekly_depression_score}/20</code>.
                `;
            }

            explanationBox.html(`<em>💡 Click any data point circle to lock that participant's clinical log here. Click another dot to switch.</em>`);

            // Bind filteredData directly onto each circle element by index,
            // since Observable Plot does not expose raw CSV rows on its internal datum.
            let lockedCircle = null;

            const allCircles = d3.select(scatterContainer).selectAll("circle");

            allCircles.each(function(_, i) {
                // Store the matching filteredData row directly on the DOM node
                this.__plotDatum__ = filteredData[i] || null;
            });

            function resetCircleStyle(el) {
                d3.select(el)
                    .attr("stroke", d3.select(el).attr("fill"))
                    .attr("stroke-width", 0.5)
                    .attr("fill-opacity", 0.25);
            }

            function highlightCircle(el) {
                d3.select(el)
                    .attr("stroke", "var(--text-main)")
                    .attr("stroke-width", 2.5)
                    .attr("fill-opacity", 0.9);
            }

            allCircles
                .style("cursor", "pointer")
                // Hover preview (does NOT overwrite locked state)
                .on("mouseover", function() {
                    if (this === lockedCircle) return;
                    d3.select(this).attr("stroke", "var(--text-muted)").attr("stroke-width", 1.8).attr("fill-opacity", 0.7);
                })
                .on("mouseout", function() {
                    if (this === lockedCircle) return;
                    resetCircleStyle(this);
                })
                // Click to lock / switch
                .on("click", function(event) {
                    event.stopPropagation();
                    const datum = this.__plotDatum__;
                    if (!datum) return;

                    // Unlock previous
                    if (lockedCircle && lockedCircle !== this) {
                        resetCircleStyle(lockedCircle);
                    }

                    lockedCircle = this;
                    highlightCircle(this);
                    explanationBox.html(generateInsightHTML(datum));

                    // Zoom effect: scale only the marks group (not axes/legend)
                    // Observable Plot renders marks in a <g> element at the end
                    d3.select(scatterContainer).select("svg").selectAll("g").last()
                        .transition().duration(400)
                        .style("transform", "scale(1.08)")
                        .style("transform-origin", "center center");
                });

            // Clicking the chart background clears the lock
            d3.select(scatterContainer).select("svg")
                .style("cursor", "default")
                .on("click", function(event) {
                    if (event.target.tagName === "circle") return;
                    if (lockedCircle) {
                        resetCircleStyle(lockedCircle);
                        lockedCircle = null;
                    }
                    explanationBox.html(`<em>💡 Click any data point circle to lock that participant's clinical log here. Click another dot to switch.</em>`)
                        ;

                    // Reset zoom - target marks group only
                    d3.select(scatterContainer).select("svg").selectAll("g").last()
                        .transition().duration(400)
                        .style("transform", "scale(1)")
                        .style("transform-origin", "center center");
                });
        }
    }

    function bindCardClickEvents(insightsMap) {
        document.querySelectorAll(".metric-card").forEach(card => {
            card.addEventListener("click", () => {
                const clickedId = card.id;
                const textBox = document.getElementById("narrative-description-area");

                if (activeNarrativeCardId === clickedId) {
                    activeNarrativeCardId = null;
                    card.style.backgroundColor = "transparent";
                    textBox.style.display = "none";
                } else {
                    document.querySelectorAll(".metric-card").forEach(c => c.style.backgroundColor = "transparent");
                    activeNarrativeCardId = clickedId;
                    card.style.backgroundColor = "var(--bg-card-active)";
                    textBox.innerHTML = insightsMap[clickedId];
                    textBox.style.display = "block";
                }
            });
        });
    }

    document.getElementById("digital-select").addEventListener("change", updateDashboard);
    document.getElementById("lifestyle-select").addEventListener("change", updateDashboard);

    document.getElementById("age-dropdown").addEventListener("change", (e) => {
        activeAge = e.target.value;
        updateDashboard();
    });

    document.getElementById("gender-dropdown").addEventListener("change", (e) => {
        activeGender = e.target.value;
        updateDashboard();
    });

    updateDashboard();
});

// =========================================================
    // FLOATING USER GUIDE MODAL POP-UP LOGIC (SAFE INITIALIZER)
    // =========================================================
    // Wrapping in a safe function ensures this runs smoothly even if 
    // other visual elements are still rendering on screen.
    function initializeUserGuideModal() {
        const openBtn = document.getElementById("open-guide-btn");
        const closeBtn = document.getElementById("close-guide-btn");
        const closeBtnBottom = document.getElementById("close-guide-btn-bottom");
        const overlay = document.getElementById("guide-modal-overlay");

        // Safety check: Only attach listeners if the HTML elements exist on the current page view
        if (openBtn && overlay) {
            openBtn.addEventListener("click", (e) => {
                e.preventDefault(); // Stop any form submission or page jumping
                overlay.style.display = "flex";
                // Minor 10ms delay ensures opacity transition kicks in visually
                setTimeout(() => { 
                    overlay.style.opacity = "1"; 
                }, 10);
            });
        }

        function hideGuideModal(e) {
            if (e) e.preventDefault();
            if (overlay) {
                overlay.style.opacity = "0";
                // Wait for the 200ms CSS fade out transition to finish before hiding display
                setTimeout(() => { 
                    overlay.style.display = "none"; 
                }, 200);
            }
        }

        if (closeBtn) closeBtn.addEventListener("click", hideGuideModal);
        if (closeBtnBottom) closeBtnBottom.addEventListener("click", hideGuideModal);
        
        // Background Dimmer Click Shield: Closes modal if clicking outside the white content card box
        if (overlay) {
            overlay.addEventListener("click", (e) => {
                if (e.target === overlay) {
                    hideGuideModal(e);
                }
            });
        }
    }

    // RUN SAFE CALL: Executes immediately, but protects browser pipeline from crashing
    try {
        initializeUserGuideModal();
    } catch (err) {
        console.warn("User Guide Modal Initialization delayed or bypassed:", err);
    }