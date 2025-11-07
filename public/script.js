const animeContainer = document.getElementById('animeContainer');

function loadVideos() {
    fetch('/api/videos')
        .then(response => response.json())
        .then(videos => {
            animeContainer.innerHTML = '';
            videos.forEach(video => {
                const animeLink = document.createElement('a');
                animeLink.href = `player.html?id=${video.id}`;
                animeLink.target = '_blank';

                const animeItem = document.createElement('div');
                animeItem.classList.add('anime-item');

                const img = document.createElement('img');
                img.src = video.image;
                img.alt = video.title;

                const title = document.createElement('div');
                title.classList.add('anime-title');
                title.textContent = video.title;

                animeItem.appendChild(img);
                animeItem.appendChild(title);
                animeLink.appendChild(animeItem);
                animeContainer.appendChild(animeLink);
            });
        });
}

loadVideos();