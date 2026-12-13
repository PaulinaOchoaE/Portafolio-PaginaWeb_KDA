from datetime import date

from django.shortcuts import get_object_or_404, render
from django.urls import reverse

from .models import Artista, Cancion, Historia, Personaje

ANIO_DEBUT = 2018


def _personajes_json(personajes):
    """Datos de los personajes para que el JavaScript arme los modales."""
    datos = []
    for p in personajes:
        datos.append({
            'id': p.pk,
            'nombre': p.nombre,
            'rol': p.rol,
            'color': p.color,
            'descripcion': p.descripcion,
            'imagen': p.imagen_url,
            'voces': [{
                'nombre': v['artista'].nombre,
                'grupo': v['artista'].grupo,
                'periodo': v['periodo'],
                'anios': v['anios'],
                'url': reverse('core:artista_detalle', args=[v['artista'].pk]),
            } for v in p.voces()],
            'canciones': [{'titulo': c.titulo, 'anio': c.anio}
                          for c in p.canciones.all()],
        })
    return datos


def _canciones_json(canciones):
    datos = []
    for c in canciones:
        datos.append({
            'id': c.pk,
            'titulo': c.titulo,
            'anio': c.anio,
            'album': c.album,
            'descripcion': c.descripcion,
            'youtube': c.youtube_id,
            'enlace': c.enlace_escuchar,
            'tiene_video': bool(c.video_url),
            'artistas': [{'nombre': a.nombre,
                          'url': reverse('core:artista_detalle', args=[a.pk])}
                         for a in c.artistas.all()],
            'personajes': [{'nombre': p.nombre, 'color': p.color}
                           for p in c.personajes.all()],
        })
    return datos


def _personajes():
    return Personaje.objects.prefetch_related('artistas', 'canciones')


def _canciones():
    return Cancion.objects.prefetch_related('artistas', 'personajes')


def inicio(request):
    personajes = list(_personajes())
    canciones = list(_canciones())
    destacadas = [c for c in canciones if c.destacada][:4]
    return render(request, 'core/inicio.html', {
        'personajes': personajes,
        'integrantes': personajes[:4],
        'canciones': destacadas,
        'titulos_cinta': [c.titulo for c in canciones],
        'hitos_recientes': list(Historia.objects.all())[-3:],
        'personajes_json': _personajes_json(personajes),
        'canciones_json': _canciones_json(destacadas),
        'stats': {
            'anios': max(date.today().year - ANIO_DEBUT, 0),
            'canciones': len(canciones),
            'voces': Artista.objects.count(),
            'personajes': len(personajes),
        },
    })


def historia(request):
    hitos = list(Historia.objects.all())
    return render(request, 'core/historia.html', {
        'hitos': hitos,
        'anios': sorted({h.anio for h in hitos if h.anio}),
    })


def personajes(request):
    lista = list(_personajes())
    anios = sorted({a for p in lista for v in p.voces() for a in v['anios']})
    return render(request, 'core/personajes.html', {
        'personajes': lista,
        'personajes_json': _personajes_json(lista),
        'anios': anios,
    })


def canciones(request):
    lista = list(_canciones())
    return render(request, 'core/canciones.html', {
        'canciones': lista,
        'canciones_json': _canciones_json(lista),
        'anios': sorted({c.anio for c in lista}),
        'personajes': list(Personaje.objects.all()),
    })


def artistas(request):
    lista = list(Artista.objects.prefetch_related('personajes', 'canciones'))
    return render(request, 'core/artistas.html', {
        'artistas': lista,
        'paises': sorted({a.pais for a in lista if a.pais}),
    })


def artista_detalle(request, pk):
    artista = get_object_or_404(Artista, pk=pk)
    personajes = list(artista.personajes.all())
    return render(request, 'core/artista_detalle.html', {
        'artista': artista,
        'personajes': personajes,
        'canciones': list(artista.canciones.prefetch_related('personajes')),
        'color': personajes[0].color if personajes else '',
    })


def quiz(request):
    # El quiz usa solo a las cuatro integrantes del grupo (las primeras por orden).
    integrantes = list(_personajes()[:4])
    return render(request, 'core/quiz.html', {
        'personajes_json': _personajes_json(integrantes),
    })
