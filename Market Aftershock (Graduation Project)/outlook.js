'use strict';

(async () => {

    const $ = id => document.getElementById(id);

    const esc = v => String(v ?? '—').replace(
        /[&<>"']/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c])
    );

    const format = d => d
        ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC'
        })
        : 'Unavailable';

    const num = (v, n = 4) =>
        typeof v === 'number' && Number.isFinite(v)
            ? v.toFixed(n)
            : '—';

    const percent = (v, n = 2) =>
        Number.isFinite(v) ? num(v, n) + '%' : '—';

    const marketName = {
        Gold: 'Gold',
        SP500: 'S&P 500',
        Brent: 'Brent Oil',
        Dollar: 'US Dollar'
    };

    const colors = {
        Gold: '#efc75a',
        SP500: '#76b5f4',
        Brent: '#d99a70',
        Dollar: '#69c6a5'
    };

    const badge = (s, warning = false) =>
        '<span class="quiet-state' +
        (warning ? ' research-warning' : '') +
        '">' + esc(s) + '</span>';

    const dateDiff = (d, days) =>
        new Date(
            Date.parse(d + 'T00:00:00Z') -
            days * 86400000
        ).toISOString().slice(0, 10);

    const set = (s, t) => {
        const e = document.querySelector(s);
        if (e) e.textContent = t;
    };


    // ==========================================
    // SOURCE COVERAGE
    // ==========================================

    async function refreshCoverage() {

        try {

            const [m, r] = await Promise.all(
                ['market-data.json', 'risk-data.json'].map(async u => {

                    const res = await fetch(u, {
                        cache: 'no-store'
                    });

                    if (!res.ok) throw Error(u);

                    return res.json();
                })
            );

            const last = a => a
                .filter(v => Number.isFinite(v[1]))
                .map(v => v[0])
                .sort()
                .at(-1);

            const rows = [
                ['Gold', last(m.series.gold), 'Published snapshot'],
                ['S&P 500', last(m.series.sp500), 'Published snapshot'],
                ['Brent Oil', last(m.series.brent), 'Published snapshot'],
                ['US Dollar Index', last(m.series.usd), 'Published snapshot'],
                ['Geopolitical Risk Index', last(r.gpr), 'Historical snapshot'],
                ['GDELT · archive date', last(r.gdelt), 'Published snapshot']
            ];

            $('source-coverage').innerHTML = rows.map(
                ([label, d, mode]) =>
                    '<tr><td>' + esc(label) +
                    '</td><td>' + format(d) +
                    '</td><td>' + badge(mode) +
                    '</td></tr>'
            ).join('');

        } catch (e) {

            $('source-coverage').innerHTML =
                '<tr><td colspan="3">Source coverage is unavailable.</td></tr>';

            console.error('Source coverage:', e);
        }
    }

    await refreshCoverage();

    setInterval(refreshCoverage, 60000);


    // ==========================================
    // FORECAST API
    // ==========================================

    let lastSnapshot = '';

    async function refresh() {

        try {

            const res = await fetch('forecast-data.json', {
                cache: 'no-store'
            });

            if (!res.ok) {
                throw Error('Forecast snapshot unavailable');
            }

            const data = await res.json();


            // Validate the eight model predictions

            if (
                data.schema_version !== 1 ||
                data.latest?.length !== 8 ||
                !Array.isArray(data.history) ||
                !data.pipeline
            ) {
                throw Error('Invalid project export');
            }

            if (lastSnapshot === data.generated_at) return;

            const warning =
                data.pipeline.sources_requiring_review > 0;

            const status = warning
                ? 'Source review required'
                : 'Research candidate';

            const max = Math.max(
                0.01,
                ...data.latest.map(r => r.volatility)
            ) * 1.12;

            set(
                '#ai-outlook .integration-status .gold-copy',
                status
            );

            set('#data-mode', 'Published snapshot · 20 Dec 2026');


            // ==========================================
            // FOUR MARKET FORECAST CARDS
            // ==========================================

            document.querySelectorAll('.forecast-card')
                .forEach(card => {

                    const market = card.dataset.market;

                    const models = data.latest.filter(
                        r => r.market === market
                    );

                    const baseline = models.find(
                        r => r.variant === 'Baseline'
                    );

                    const extended = models.find(
                        r => r.variant === 'Extended'
                    );

                    if (!baseline || !extended) {
                        throw Error('Missing forecast variant');
                    }

                    card.querySelector('.forecast-label')
                        .textContent =
                        'Predicted volatility · ' +
                        data.horizon +
                        ' trading sessions';

                    card.querySelector('.forecast-value')
                        .innerHTML =
                        '<span>' +
                        percent(extended.volatility) +
                        '</span><small>Extended<br>Baseline ' +
                        percent(baseline.volatility) +
                        '</small>';

                    const plot =
                        card.querySelector('.forecast-plot');

                    plot.classList.add('forecast-comparison');

                    plot.setAttribute(
                        'aria-label',
                        marketName[market] +
                        ', Baseline ' +
                        percent(baseline.volatility) +
                        ', Extended ' +
                        percent(extended.volatility)
                    );

                    plot.innerHTML =
                        '<div class="forecast-bars">' +

                        [baseline, extended].map(r =>

                            '<div class="forecast-bar-row">' +

                            '<span>' + r.variant + '</span>' +

                            '<div class="forecast-bar-track">' +

                            '<div class="forecast-bar ' +
                            r.variant.toLowerCase() +

                            '" style="width:' +

                            Math.min(
                                100,
                                Math.max(
                                    0,
                                    r.volatility / max * 100
                                )
                            ) +

                            '%"></div></div>' +

                            '<b>' +
                            percent(r.volatility) +
                            '</b></div>'

                        ).join('') +

                        '<div class="forecast-bar-caption">' +
                        'Shared scale across all four markets · non-annualized' +
                        '</div></div>';

                    const foot = card.querySelectorAll(
                        '.forecast-footer strong'
                    );

                    foot[0].textContent =
                        format(data.forecast_date);

                    foot[1].textContent = status;

                });


            // ==========================================
            // MODEL EVALUATION
            // ==========================================

            $('model-results').innerHTML =
                data.evaluation.map(r => {

                    const [market, , variant] =
                        r.experiment.split('_');

                    return '<tr><td>' +

                        '<i class="row-symbol" style="background:' +
                        colors[market] +
                        '"></i>' +

                        esc(marketName[market]) +

                        '</td><td>' + esc(variant) +
                        '</td><td>' + esc(r.model) +
                        '</td><td>' + num(r.rmse) +
                        '</td><td>' + num(r.mae) +
                        '</td><td>' + num(r.r2) +

                        '</td><td>' +
                        badge('Research model') +

                        '</td></tr>';

                }).join('');


            // ==========================================
            // GEO IMPACT & STATISTICAL SIGNIFICANCE
            // ==========================================

            const sig = Object.fromEntries(
                data.significance.map(r => [r.market, r])
            );

            $('geo-results').innerHTML =
                data.geo.map(r => {

                    const significance = sig[r.market];

                    const pValue =
                        significance?.p_value == null
                            ? 'N/A'
                            : num(significance.p_value);

                    const significant =
                        significance?.significant == null
                            ? 'N/A'
                            : significance.significant
                                ? 'Yes'
                                : 'No';

                    return '<tr><td>' +

                        '<i class="row-symbol" style="background:' +
                        colors[r.market] +
                        '"></i>' +

                        esc(marketName[r.market]) +

                        '</td><td>' +
                        num(r.baseline_rmse) +

                        '</td><td>' +
                        num(r.extended_rmse) +

                        '</td><td>' +
                        percent(r.improvement_pct, 3) +

                        '</td><td>' +
                        pValue +

                        '</td><td>' +
                        badge(
                            significant,
                            significance?.significant !== true
                        ) +

                        '</td></tr>';

                }).join('');


            // ==========================================
            // FORECAST HISTORY
            // ==========================================

            const history = new Map();

            for (const r of data.history) {

                if (!history.has(r.date)) {
                    history.set(r.date, {});
                }

                history.get(r.date)[r.experiment] = r;
            }

            $('forecast-history-summary').textContent =

                history.size +

                ' recorded forecast date' +

                (history.size === 1 ? '' : 's') +

                ' · ' +

                data.history.length +

                ' model outputs. ' +

                (history.size === 1
                    ? 'A trend cannot be drawn from a single date.'
                    : 'No interpolation between runs.');


            const experiments = [

                'Gold_Volatility_Baseline',
                'Gold_Volatility_Extended',

                'SP500_Volatility_Baseline',
                'SP500_Volatility_Extended',

                'Brent_Volatility_Baseline',
                'Brent_Volatility_Extended',

                'Dollar_Volatility_Baseline',
                'Dollar_Volatility_Extended'

            ];

            $('forecast-history').innerHTML =

                [...history].reverse().map(([date, rows]) => {

                    const needsReview = Object.values(rows)
                        .some(r =>
                            String(r.status ?? '')
                                .includes('Review Required')
                        );

                    return '<tr><td>' +

                        format(date) +

                        '</td>' +

                        experiments.map(id =>

                            '<td>' +
                            percent(rows[id]?.volatility) +
                            '</td>'

                        ).join('') +

                        '<td>' +

                        badge(
                            needsReview
                                ? 'Source review required'
                                : 'Research candidate',
                            needsReview
                        ) +

                        '</td></tr>';

                }).join('');


            // ==========================================
            // PIPELINE STATUS
            // ==========================================

            $('pipeline-run-date').textContent =

                'Generated ' +

                new Date(data.generated_at).toLocaleString(
                    'en-GB',
                    { timeZone: 'UTC' }
                ) +

                ' UTC · Forecast date ' +

                format(data.forecast_date);

            $('pipeline-run-status').textContent =
                data.pipeline.execution_status;

            $('run-metrics').innerHTML = [

                ['Dataset rows', data.pipeline.dataset_rows],

                ['Validated features', data.pipeline.features],

                ['Models executed', data.pipeline.models],

                [
                    'Sources requiring review',
                    data.pipeline.sources_requiring_review
                ]

            ].map(([label, val]) =>

                '<div><span>' +

                esc(label) +

                '</span><strong>' +

                Number(val).toLocaleString('en-US') +

                '</strong></div>'

            ).join('');


            // ==========================================
            // DATA FRESHNESS
            // ==========================================

            $('pipeline-freshness').innerHTML =

                data.freshness.map(r =>

                    '<tr><td>' +

                    esc(marketName[r.source] || r.source) +

                    '</td><td>' +

                    format(dateDiff(r.date, r.age_days)) +

                    '</td><td>' +

                    r.age_days + ' days' +

                    '</td><td>' +

                    badge(
                        r.status,
                        r.status === 'Review Required'
                    ) +

                    '</td></tr>'

                ).join('');


            const states = document.querySelectorAll(
                '.pipeline-status>div'
            );

            states[1].querySelector('small').textContent =
                'Successful exported run · not live';

            states[2].querySelector('small').textContent =
                data.pipeline.models +
                ' volatility outputs published';

            states[2].querySelector('.pipeline-mark')
                .classList.add('recorded');

            states[3].querySelector('small').textContent =
                'No validated buy/sell signal';

            set(
                '#decision-status',
                warning ? 'Source review' : 'Not validated'
            );

            lastSnapshot = data.generated_at;


        } catch (e) {

            if (!lastSnapshot) {

                set(
                    '#ai-outlook .integration-status .gold-copy',
                    'Project output unavailable'
                );

                set(
                    '#pipeline-run-date',
                    'No valid forecast snapshot loaded.'
                );

            } else {

                set(
                    '#ai-outlook .integration-status .gold-copy',
                    'Last valid snapshot · refresh unavailable'
                );
            }

            console.warn('Project export:', e.message);
        }
    }


    // ==========================================
    // AUTOMATIC REFRESH EVERY 60 SECONDS
    // ==========================================

    await refresh();

    setInterval(refresh, 60000);

})();