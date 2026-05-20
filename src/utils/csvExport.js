/**
 * Exports JSON data to a CSV file and triggers a browser download.
 * 
 * @param {Array<Object>} data Array of objects containing the row data.
 * @param {Array<string>} headers Column headers.
 * @param {Array<string>} keys Keys mapping to object properties for each column.
 * @param {string} filename Output file name.
 */
export function exportToCSV(data, headers, keys, filename = 'report.csv') {
  if (!data || !data.length) {
    alert("No data available to export.");
    return;
  }

  // 1. Create headers row
  const csvRows = [headers.join(',')];

  // 2. Parse data rows
  for (const row of data) {
    const values = keys.map(key => {
      let val = row[key];
      
      // Handle nested values or custom formatting
      if (val === undefined || val === null) {
        val = '';
      } else if (typeof val === 'object') {
        // Stringify nested objects (like arrays of medicines)
        val = JSON.stringify(val).replace(/"/g, '""');
      } else if (typeof val === 'string') {
        // Escape quotes and double-wrap
        val = val.replace(/"/g, '""');
      }
      
      return `"${val}"`;
    });
    
    csvRows.push(values.join(','));
  }

  // 3. Construct Blob and trigger download
  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
