import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// --- PDF & SCREENSHOT FUNCTIONS ---

// Helper function to wait for charts to load
export const waitForChartsLoad = () => new Promise(resolve => setTimeout(resolve, 3000));

// Capture screenshot of full train view (formation + coach details)
export const captureCoachScreenshot = async (trainId: string, coachId: string): Promise<string> => {
    try {
        // Wait for charts to render
        await waitForChartsLoad();
        
        // Capture the main app container (not full body to avoid extra white space)
        const appElement = document.querySelector('div[class*="flex h-screen"]') as HTMLElement;
        if (!appElement) {
            throw new Error('App container not found');
        }
        
        // Get actual dimensions of the app content
        const rect = appElement.getBoundingClientRect();
        
        // Capture the main app area with proper resolution
        const canvas = await html2canvas(appElement, {
            backgroundColor: '#ffffff',
            scale: 2.0, // Optimized scale for quality vs size
            useCORS: true,
            allowTaint: true,
            logging: false,
            width: rect.width,
            height: rect.height,
            scrollX: 0,
            scrollY: 0,
            ignoreElements: (element) => {
                // Ignore overlay elements during screenshot
                const el = element as HTMLElement;
                return el.classList?.contains('fixed') && el.style?.zIndex === '50';
            },
            onclone: (clonedDoc) => {
                // Remove any overlays from cloned document
                const overlays = clonedDoc.querySelectorAll('[style*="z-index: 50"], .fixed');
                overlays.forEach(el => el.remove());
                
                // Ensure proper styling in cloned document
                const clonedApp = clonedDoc.querySelector('div[class*="flex h-screen"]') as HTMLElement;
                if (clonedApp) {
                    clonedApp.style.width = `${rect.width}px`;
                    clonedApp.style.height = `${rect.height}px`;
                }
            }
        });
        
        console.log(`Screenshot dimensions: ${canvas.width}x${canvas.height} for ${trainId}-${coachId}`);
        return canvas.toDataURL('image/png', 0.95); // Slight compression for size
    } catch (error) {
        console.error(`Failed to capture screenshot for ${trainId}-${coachId}:`, error);
        throw error;
    }
};

// Generate PDF from array of screenshots
export const generatePDF = async (screenshots: Array<{trainId: string, coachId: string, image: string}>) => {
    const appElement = document.querySelector('div[class*="flex h-screen"]') as HTMLElement;
    if (!appElement) {
        throw new Error('App container not found');
    }
    
    // Get actual dimensions of the app content
    const rect = appElement.getBoundingClientRect();
    // Create a new jsPDF instance in landscape mode with rect dimensions
    const pdf = new jsPDF('landscape', 'pt', [rect.width, rect.height]);
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    screenshots.forEach(({image}, index) => {
        if (index > 0) pdf.addPage();
        
        // Scale to fit
        const imgProps = pdf.getImageProperties(image);
        const imgWidth = pageWidth;
        const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
        
        // Center horizontally
        const xOffset = (pageWidth - imgWidth) / 2;
        const yOffset = 0;
        
        pdf.addImage(image, 'PNG', xOffset, yOffset, imgWidth, imgHeight);
    });
    
    return pdf.output('blob');
};

// Download file helper
export const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

