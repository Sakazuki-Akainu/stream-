const videoPlayer = document.getElementById('videoPlayer');
const videoTitle = document.getElementById('videoTitle');
const qualitySelector = document.getElementById('qualitySelector');
const downloadLinks = document.getElementById('downloadLinks');

const urlParams = new URLSearchParams(window.location.search);
const videoId = urlParams.get('id');

let selectedQuality = '534p'; // Default quality

function loadVideo() {
    fetch(`/api/videos/${videoId}`)
        .then(response => response.json())
        .then(video => {
            videoTitle.textContent = video.title;
            updateQualitySelector(video);
            updateDownloadLinks(video);
            playVideo(video);
        });
}

function updateQualitySelector(video) {
    qualitySelector.innerHTML = '';
    const qualities = ['4k', '800p', '534p', '266p'];
    qualities.forEach(quality => {
        const fileId = video[`gdrive_file_id_${quality}`];
        if (fileId && fileId !== 'YOUR_GOOGLE_DRIVE_FILE_ID') {
            const button = document.createElement('button');
            button.dataset.quality = quality;
            button.textContent = quality;
            if (quality === selectedQuality) {
                button.classList.add('active');
            }
            button.addEventListener('click', () => {
                selectedQuality = quality;
                playVideo(video);
                // Update active button style
                document.querySelectorAll('.quality-selector button').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
            });
            qualitySelector.appendChild(button);
        }
    });
}

function updateDownloadLinks(video) {
    downloadLinks.innerHTML = '';
    const qualities = ['4k', '800p', '534p', '266p'];
    qualities.forEach(quality => {
        const fileId = video[`gdrive_file_id_${quality}`];
        if (fileId && fileId !== 'YOUR_GOOGLE_DRIVE_FILE_ID') {
            const link = document.createElement('a');
            link.href = `/gdrive-video/${fileId}`;
            link.textContent = `Download ${quality}`;
            link.download = `${video.title} - ${quality}.mp4`;
            downloadLinks.appendChild(link);
        }
    });
}

function playVideo(video) {
    const fileId = video[`gdrive_file_id_${selectedQuality}`];
    if (fileId && fileId !== 'YOUR_GOOGLE_DRIVE_FILE_ID') {
        videoPlayer.src = `/gdrive-video/${fileId}`;
        videoPlayer.play();
    }
}

if (videoId) {
    loadVideo();
} else {
    videoTitle.textContent = 'No video selected';
}