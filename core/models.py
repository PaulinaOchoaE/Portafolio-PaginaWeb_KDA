from urllib.parse import parse_qs, quote_plus, urlparse

from django.db import models

COLOR_POR_DEFECTO = '#ff4fa3'


class Artista(models.Model):
    nombre = models.CharField(max_length=100)
    pais = models.CharField(max_length=60, blank=True)
    grupo = models.CharField(
        max_length=80, blank=True,
        help_text='Grupo al que pertenece, por ejemplo (G)I-DLE.',
    )
    biografia = models.TextField(blank=True)
    imagen_url = models.URLField(blank=True)

    class Meta:
        ordering = ['nombre']
        verbose_name = 'artista'
        verbose_name_plural = 'artistas'

    def __str__(self):
        return self.nombre


class Personaje(models.Model):
    nombre = models.CharField(max_length=60)
    rol = models.CharField(max_length=80, blank=True)
    color = models.CharField(
        max_length=7, default=COLOR_POR_DEFECTO,
        help_text='Color en formato #rrggbb. Se usa como acento en el sitio.',
    )
    descripcion = models.TextField(blank=True)
    imagen_url = models.URLField(blank=True)
    artistas = models.ManyToManyField(
        Artista, blank=True, related_name='personajes'
    )
    orden = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['orden', 'nombre']
        verbose_name = 'personaje'
        verbose_name_plural = 'personajes'

    def __str__(self):
        return self.nombre

    def voces(self):
        """Artistas que han dado voz al personaje, con los años en que
        aparecen juntos en una canción (por ejemplo 2018 – 2020)."""
        resultado = []
        for artista in self.artistas.all():
            anios = sorted(
                Cancion.objects.filter(artistas=artista, personajes=self)
                .values_list('anio', flat=True)
            )
            if not anios:
                periodo = ''
            elif anios[0] == anios[-1]:
                periodo = str(anios[0])
            else:
                periodo = f'{anios[0]} – {anios[-1]}'
            resultado.append({
                'artista': artista,
                'periodo': periodo,
                'anios': sorted(set(anios)),
            })
        resultado.sort(key=lambda v: (v['anios'][0] if v['anios'] else 9999,
                                      v['artista'].nombre))
        return resultado


class Cancion(models.Model):
    titulo = models.CharField(max_length=120)
    anio = models.PositiveIntegerField('año de lanzamiento')
    album = models.CharField(
        'álbum o EP', max_length=80, blank=True,
        help_text='Por ejemplo: ALL OUT (EP). Déjalo vacío si es un sencillo.',
    )
    descripcion = models.TextField(blank=True)
    video_url = models.URLField(blank=True)
    portada_url = models.URLField(blank=True)
    artistas = models.ManyToManyField(
        Artista, blank=True, related_name='canciones'
    )
    personajes = models.ManyToManyField(
        Personaje, blank=True, related_name='canciones'
    )
    destacada = models.BooleanField(default=False)

    class Meta:
        ordering = ['-destacada', 'anio']
        verbose_name = 'canción'
        verbose_name_plural = 'canciones'

    def __str__(self):
        return f'{self.titulo} ({self.anio})'

    @property
    def youtube_id(self):
        """ID del video si video_url es un enlace de YouTube; si no, ''."""
        if not self.video_url:
            return ''
        url = urlparse(self.video_url)
        host = (url.hostname or '').replace('www.', '')
        if host == 'youtu.be':
            return url.path.lstrip('/')[:20]
        if host in ('youtube.com', 'm.youtube.com', 'music.youtube.com'):
            if url.path == '/watch':
                return parse_qs(url.query).get('v', [''])[0][:20]
            if url.path.startswith(('/embed/', '/shorts/')):
                return url.path.split('/')[2][:20]
        return ''

    @property
    def enlace_escuchar(self):
        """Video propio si existe; si no, una búsqueda en YouTube."""
        if self.video_url:
            return self.video_url
        return ('https://www.youtube.com/results?search_query='
                + quote_plus(f'K/DA {self.titulo}'))


class Historia(models.Model):
    titulo = models.CharField(max_length=120)
    fecha = models.DateField(null=True, blank=True)
    etiqueta = models.CharField(
        max_length=40, blank=True,
        help_text='Texto que se muestra en lugar de la fecha, '
                  'por ejemplo "2021 – 2025".',
    )
    descripcion = models.TextField()
    orden = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['orden', 'fecha']
        verbose_name = 'hito de la historia'
        verbose_name_plural = 'historia'

    def __str__(self):
        return self.titulo

    @property
    def anio(self):
        if self.fecha:
            return self.fecha.year
        digitos = ''.join(c for c in self.etiqueta if c.isdigit())
        return int(digitos[:4]) if len(digitos) >= 4 else None
