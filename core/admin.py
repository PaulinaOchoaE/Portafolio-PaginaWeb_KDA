from django.contrib import admin
from .models import Artista, Personaje, Cancion, Historia


@admin.register(Artista)
class ArtistaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'grupo', 'pais')
    list_filter = ('pais',)
    search_fields = ('nombre', 'grupo')


@admin.register(Personaje)
class PersonajeAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'rol', 'color', 'orden')
    search_fields = ('nombre',)
    filter_horizontal = ('artistas',)


@admin.register(Cancion)
class CancionAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'anio', 'album', 'destacada')
    list_filter = ('destacada', 'anio')
    search_fields = ('titulo',)
    filter_horizontal = ('artistas', 'personajes')


@admin.register(Historia)
class HistoriaAdmin(admin.ModelAdmin):
    list_display = ('titulo', 'fecha', 'etiqueta', 'orden')
