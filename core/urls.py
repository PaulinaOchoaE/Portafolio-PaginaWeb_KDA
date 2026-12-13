from django.urls import path
from . import views

app_name = 'core'

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('historia/', views.historia, name='historia'),
    path('personajes/', views.personajes, name='personajes'),
    path('canciones/', views.canciones, name='canciones'),
    path('artistas/', views.artistas, name='artistas'),
    path('artistas/<int:pk>/', views.artista_detalle, name='artista_detalle'),
    path('quiz/', views.quiz, name='quiz'),
]
