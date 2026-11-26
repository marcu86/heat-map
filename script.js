const TEMP_DATA_URL =
  "https://raw.githubusercontent.com/freeCodeCamp/ProjectReferenceData/master/global-temperature.json";

const dims = {
  width: 1100,
  height: 520,
  paddingTop: 30,
  paddingRight: 40,
  paddingBottom: 95,
  paddingLeft: 85
};

const monthNames = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

const colorPalette = [
  "#313695", "#4575b4", "#74add1", "#abd9e9",
  "#fee090", "#fdae61", "#f46d43", "#d73027"
];

const svg = d3
  .select("#chart")
  .append("svg")
  .attr("width", dims.width)
  .attr("height", dims.height);

const tooltip = d3
  .select("body")
  .append("div")
  .attr("id", "tooltip");

fetch(TEMP_DATA_URL)
  .then((res) => res.json())
  .then((dataset) => {
    const baseTemp = dataset.baseTemperature;
    const records = dataset.monthlyVariance;

    const years = Array.from(new Set(records.map((d) => d.year)));
    const minTemp = baseTemp + d3.min(records, (d) => d.variance);
    const maxTemp = baseTemp + d3.max(records, (d) => d.variance);

    // Escala de colores cuantizada en 8 tramos
    const colorScale = d3
      .scaleQuantize()
      .domain([minTemp, maxTemp])
      .range(colorPalette);

    // Escala X (años discretos) y Escala Y (meses 0..11)
    const xScale = d3
      .scaleBand()
      .domain(years)
      .range([dims.paddingLeft, dims.width - dims.paddingRight]);

    const yScale = d3
      .scaleBand()
      .domain([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
      .range([dims.paddingTop, dims.height - dims.paddingBottom]);

    // Eje X mostrando una marca cada 10 años
    const xAxis = d3
      .axisBottom(xScale)
      .tickValues(years.filter((yr) => yr % 10 === 0))
      .tickFormat(d3.format("d"));

    const yAxis = d3
      .axisLeft(yScale)
      .tickFormat((m) => monthNames[m]);

    svg
      .append("g")
      .attr("id", "x-axis")
      .attr("transform", `translate(0, ${dims.height - dims.paddingBottom})`)
      .call(xAxis);

    svg
      .append("g")
      .attr("id", "y-axis")
      .attr("transform", `translate(${dims.paddingLeft}, 0)`)
      .call(yAxis);

    // Celdas del mapa de calor (.cell)
    svg
      .selectAll(".cell")
      .data(records)
      .enter()
      .append("rect")
      .attr("class", "cell")
      .attr("data-month", (d) => d.month - 1)
      .attr("data-year", (d) => d.year)
      .attr("data-temp", (d) => baseTemp + d.variance)
      .attr("x", (d) => xScale(d.year))
      .attr("y", (d) => yScale(d.month - 1))
      .attr("width", xScale.bandwidth())
      .attr("height", yScale.bandwidth())
      .attr("fill", (d) => colorScale(baseTemp + d.variance))
      .on("mouseover", (event, d) => {
        const actualTemp = (baseTemp + d.variance).toFixed(2);
        const diff = d.variance >= 0 ? `+${d.variance.toFixed(2)}` : d.variance.toFixed(2);

        tooltip
          .style("opacity", 1)
          .style("left", `${event.pageX + 12}px`)
          .style("top", `${event.pageY - 40}px`)
          .attr("data-year", d.year)
          .html(
            `<strong>${d.year} - ${monthNames[d.month - 1]}</strong><br>` +
            `Temperatura: ${actualTemp}℃<br>` +
            `Variación: ${diff}℃`
          );
      })
      .on("mouseout", () => {
        tooltip.style("opacity", 0);
      });

    // Leyenda obligatoria (#legend) con rectángulos de colores y escala térmica
    const legendWidth = 360;
    const legendHeight = 22;
    const legendCellWidth = legendWidth / colorPalette.length;

    const legend = svg
      .append("g")
      .attr("id", "legend")
      .attr(
        "transform",
        `translate(${dims.paddingLeft}, ${dims.height - 45})`
      );

    legend
      .selectAll("rect")
      .data(colorPalette)
      .enter()
      .append("rect")
      .attr("x", (d, i) => i * legendCellWidth)
      .attr("y", 0)
      .attr("width", legendCellWidth)
      .attr("height", legendHeight)
      .attr("fill", (d) => d);

    const legendScale = d3
      .scaleLinear()
      .domain([minTemp, maxTemp])
      .range([0, legendWidth]);

    const thresholds = colorPalette.map((c) => colorScale.invertExtent(c)[0]);
    thresholds.push(maxTemp);

    const legendAxis = d3
      .axisBottom(legendScale)
      .tickValues(thresholds)
      .tickFormat(d3.format(".1f"));

    legend
      .append("g")
      .attr("transform", `translate(0, ${legendHeight})`)
      .call(legendAxis);
  });
