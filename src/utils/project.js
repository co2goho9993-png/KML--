export const saveProject = (state) => {
    const { basemap, mapCenter, mapZoom, layers, showRfborders, showDarkening, mapRotation, useKmlColors } = state;
    const projectData = {
        version: "1.1",
        basemap,
        mapCenter,
        mapZoom,
        showRfborders,
        showDarkening,
        mapRotation,
        useKmlColors,
        layers: layers.map(l => ({
            name: l.name,
            geoJson: l.geoJson,
            id: l.id,
            category: l.category
        }))
    };

    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().replace(/:/g, '-').slice(0, 16);
    a.download = `gv-project-${dateStr}.json`;
    a.click();

    URL.revokeObjectURL(url);
};

export const loadProject = (file, setStateCallback) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.version) {
                    setStateCallback(data);
                    resolve(true);
                } else {
                    reject(new Error("Invalid project file"));
                }
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsText(file);
    });
};
