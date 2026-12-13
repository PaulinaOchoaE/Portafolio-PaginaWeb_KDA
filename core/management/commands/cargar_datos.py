"""Carga los datos de K/DA (personajes, voces, canciones e historia).

Uso:
    python manage.py cargar_datos            # crea lo que falte, no pisa tus cambios
    python manage.py cargar_datos --forzar   # sobrescribe con los datos originales

Es seguro ejecutarlo varias veces: busca cada registro por nombre/título.
Fuentes: Wikipedia (K/DA, All Out), Strafe, Korea Herald, GosuGamers, Inven
Global, Soompi, Generasia y Insider Gaming (consultadas en noviembre de 2026).
"""
from datetime import date

from django.core.management.base import BaseCommand
from django.db import transaction

from core.models import COLOR_POR_DEFECTO, Artista, Cancion, Historia, Personaje

ARTISTAS = [
    # nombre, país, grupo, biografía
    ('Miyeon', 'Corea del Sur', '(G)I-DLE',
     'Cantante surcoreana, integrante de (G)I-DLE. Es la voz de Ahri desde el '
     'debut de K/DA en 2018 y continúa en el regreso de 2026.'),
    ('Soyeon', 'Corea del Sur', '(G)I-DLE',
     'Cantante, rapera y compositora, líder de (G)I-DLE. Es la voz de Akali '
     'en K/DA y también participó en True Damage, otro grupo virtual de Riot.'),
    ('Madison Beer', 'Estados Unidos', '',
     'Cantante y compositora estadounidense. Fue la voz de Evelynn en '
     'POP/STARS (2018) y en el EP ALL OUT (2020).'),
    ('Jaira Burns', 'Estados Unidos', '',
     'Cantante estadounidense. Fue la voz de Kai\'Sa en POP/STARS (2018) y '
     'en MORE (2020).'),
    ('Sophie Powers', 'Canadá', '',
     'Cantante canadiense. Es la nueva voz de Evelynn en el regreso de K/DA '
     'en 2026.'),
    ('Mimi Webb', 'Reino Unido', '',
     'Cantante inglesa. Es la nueva voz de Kai\'Sa en el regreso de K/DA '
     'en 2026.'),
    ('Lexie Liu', 'China', '',
     'Artista china. Da voz a Seraphine en MORE (2020), la canción donde la '
     'campeona se une a K/DA.'),
    ('Kim Petras', 'Alemania', '',
     'Cantante alemana. Colaboró con Madison Beer en VILLAIN, el solo de '
     'Evelynn en ALL OUT (2020).'),
    ('Bea Miller', 'Estados Unidos', '',
     'Cantante estadounidense. Participó en THE BADDEST, el sencillo del '
     'regreso de K/DA en 2020.'),
    ('Wolftyla', '', '',
     'Artista invitada en THE BADDEST y en DRUM GO DUM, del EP ALL OUT (2020).'),
    ('Aluna', 'Reino Unido', '',
     'Cantante británica. Participó en DRUM GO DUM, el solo de Kai\'Sa en '
     'ALL OUT (2020).'),
    ('Bekuh BOOM', 'Estados Unidos', '',
     'Cantautora estadounidense, colaboradora frecuente de grupos de K-pop. '
     'Participó en DRUM GO DUM e I\'LL SHOW YOU y es una de las '
     'compositoras de ALL OUT.'),
    ('Jihyo', 'Corea del Sur', 'TWICE',
     'Integrante de TWICE. Cantó en I\'LL SHOW YOU, el solo de Ahri en ALL OUT.'),
    ('Nayeon', 'Corea del Sur', 'TWICE',
     'Integrante de TWICE. Cantó en I\'LL SHOW YOU, el solo de Ahri en ALL OUT.'),
    ('Sana', 'Japón', 'TWICE',
     'Integrante de TWICE. Cantó en I\'LL SHOW YOU, el solo de Ahri en ALL OUT.'),
    ('Chaeyoung', 'Corea del Sur', 'TWICE',
     'Integrante de TWICE. Cantó en I\'LL SHOW YOU, el solo de Ahri en ALL OUT.'),
    ('Annika Wells', '', '',
     'Artista acreditada en I\'LL SHOW YOU, de ALL OUT (2020).'),
    ('Sorana', '', '',
     'Artista invitada en GIRLS, canción del EP FIRESTARTER (2026).'),
    ('Royal & The Serpent', 'Estados Unidos', '',
     'Artista invitada en GIRLS, canción del EP FIRESTARTER (2026).'),
]

PERSONAJES = [
    # nombre, orden, color, rol, descripción, voces
    ('Ahri', 1, '#ff4fa3', 'Líder · Vocalista principal',
     'La zorro de nueve colas de League of Legends, reinventada como la líder '
     'del grupo. En la historia de K/DA, Ahri decide dejar su carrera en '
     'solitario para formar el grupo con las demás. Es una de las dos voces '
     'principales.',
     ['Miyeon']),
    ('Akali', 2, '#b266ff', 'Rapera · Bailarina',
     'La asesina rebelde del juego convertida en la rapera del grupo: mucha '
     'actitud, mucha energía en el escenario y las partes de rap más fuertes. '
     'Lidera THE BADDEST.',
     ['Soyeon']),
    ('Evelynn', 3, '#ff3b5c', 'Vocalista principal',
     'La seductora y misteriosa del grupo, con el estilo más oscuro y '
     'glamuroso. Comparte con Ahri el papel de voz principal y protagoniza '
     'VILLAIN. Su voz cambió en 2026.',
     ['Madison Beer', 'Sophie Powers']),
    ('Kai\'Sa', 4, '#38bdf8', 'Vocalista · Bailarina',
     'Del Vacío en el juego, aquí es una cantante y bailarina de estilo '
     'moderno y urbano. Protagoniza DRUM GO DUM. Su voz cambió en 2026.',
     ['Jaira Burns', 'Mimi Webb']),
    ('Seraphine', 5, '#fbbf24', 'Invitada especial',
     'Cantante y compositora que Riot presentó en 2020 con perfiles propios '
     'en redes sociales. Se unió a K/DA en MORE y recibió su propio skin '
     'K/DA. En el regreso de 2026 el grupo vuelve como cuarteto, sin ella.',
     ['Lexie Liu']),
]

# título, año, álbum, descripción, destacada, artistas, personajes
IDS_GRUPO = ['Ahri', 'Akali', 'Evelynn', 'Kai\'Sa']
CANCIONES = [
    ('POP/STARS', 2018, '',
     'La canción del debut. Se presentó en la ceremonia de apertura del '
     'Mundial 2018 en Incheon con una actuación de realidad aumentada junto '
     'a sus cuatro voces reales.',
     True, ['Miyeon', 'Soyeon', 'Madison Beer', 'Jaira Burns'], IDS_GRUPO),
    ('THE BADDEST', 2020, 'ALL OUT (EP)',
     'El regreso del grupo tras casi dos años, estrenado el 27 de agosto de '
     '2020. Akali lleva la voz líder y abre la lista del EP.',
     False, ['Soyeon', 'Miyeon', 'Bea Miller', 'Wolftyla'], IDS_GRUPO),
    ('MORE', 2020, 'ALL OUT (EP)',
     'El tema grupal donde K/DA presenta a Seraphine. Estrenó video el 28 de '
     'octubre de 2020 y está cantado en tres idiomas.',
     True, ['Madison Beer', 'Miyeon', 'Soyeon', 'Jaira Burns', 'Lexie Liu'],
     IDS_GRUPO + ['Seraphine']),
    ('VILLAIN', 2020, 'ALL OUT (EP)',
     'El solo de Evelynn, con un tono más oscuro que el resto del EP. '
     'Madison Beer y Kim Petras ponen la voz.',
     False, ['Madison Beer', 'Kim Petras'], ['Evelynn']),
    ('DRUM GO DUM', 2020, 'ALL OUT (EP)',
     'El solo de Kai\'Sa, con ritmo urbano y baile. Participan Aluna, '
     'Wolftyla y Bekuh BOOM.',
     False, ['Aluna', 'Wolftyla', 'Bekuh BOOM'], ['Kai\'Sa']),
    ('I\'LL SHOW YOU', 2020, 'ALL OUT (EP)',
     'El solo de Ahri y la canción que cierra el EP. Cuatro integrantes de '
     'TWICE ponen la voz, junto a Bekuh BOOM y Annika Wells.',
     False, ['Jihyo', 'Nayeon', 'Sana', 'Chaeyoung', 'Bekuh BOOM',
             'Annika Wells'], ['Ahri']),
    ('FIRESTARTER', 2026, 'FIRESTARTER (EP)',
     'El sencillo del regreso, seis años después. Video animado en '
     'colaboración con Fortiche, el estudio de Arcane, y nuevas voces para '
     'Evelynn y Kai\'Sa.',
     True, ['Miyeon', 'Soyeon', 'Sophie Powers', 'Mimi Webb'], IDS_GRUPO),
    ('WATCH ME', 2026, 'FIRESTARTER (EP)',
     'Segunda canción del EP del regreso, con las dos nuevas voces del '
     'grupo: Sophie Powers y Mimi Webb.',
     False, ['Sophie Powers', 'Mimi Webb'], ['Evelynn', 'Kai\'Sa']),
    ('NEVER GOING BACK', 2026, 'FIRESTARTER (EP)',
     'Tercera canción del EP, a cargo de Miyeon y Soyeon como Ahri y Akali. '
     'Tiene visualizer oficial desde el 28 de octubre de 2026.',
     False, ['Miyeon', 'Soyeon'], ['Ahri', 'Akali']),
    ('GIRLS (con DJ Sona)', 2026, 'FIRESTARTER (EP)',
     'Cierre del EP, una colaboración con DJ Sona. Participan Sophie '
     'Powers, Sorana y Royal & The Serpent.',
     False, ['Sophie Powers', 'Sorana', 'Royal & The Serpent'], ['Evelynn']),
]

# título, fecha, etiqueta, descripción, orden
HISTORIA = [
    ('Debut en el Mundial de LoL', date(2018, 11, 3), '3 nov 2018',
     'K/DA se presenta en la ceremonia de apertura del Mundial 2018 en '
     'Incheon, Corea del Sur, con una actuación de realidad aumentada junto '
     'a sus cuatro voces reales. Estrenan POP/STARS y los skins K/DA.', 1),
    ('Nace True Damage', None, '2019',
     'Riot lanza otro grupo virtual para el Mundial 2019, True Damage, donde '
     'Soyeon vuelve a participar como Akali.', 2),
    ('Regreso con THE BADDEST', date(2020, 8, 27), '27 ago 2020',
     'Después de casi dos años, el grupo vuelve con un sencillo junto a '
     '(G)I-DLE, Bea Miller y Wolftyla.', 3),
    ('MORE y la llegada de Seraphine', date(2020, 10, 28), '28 oct 2020',
     'Sale el video de MORE, en tres idiomas, que presenta a Seraphine junto '
     'a K/DA con la voz de la artista china Lexie Liu.', 4),
    ('EP ALL OUT', date(2020, 11, 6), '6 nov 2020',
     'Primer EP oficial, con cinco canciones: un tema grupal, otro con '
     'Seraphine y un solo para cada integrante.', 5),
    ('Pausa musical', None, '2021 – 2025',
     'Sin música nueva, K/DA sigue presente en el juego: skins, Teamfight '
     'Tactics (con Lillia y Neeko como superfans) y la serie Just Dance.', 6),
    ('Regreso con FIRESTARTER', date(2026, 10, 19), '18 – 19 oct 2026',
     'Seis años después llega FIRESTARTER, con video animado en colaboración '
     'con Fortiche, el estudio de Arcane, y nuevas voces para Evelynn y '
     'Kai\'Sa. Miyeon y Soyeon continúan.', 7),
    ('EP FIRESTARTER', date(2026, 10, 22), '21 – 22 oct 2026',
     'Llega el EP de cuatro canciones: FIRESTARTER, WATCH ME, NEVER GOING '
     'BACK y GIRLS (con DJ Sona). Los skins FIRESTARTER incluyen dos '
     'Míticos, para Evelynn y Akali.', 8),
    ('Mundial 2026 en Nueva York', date(2026, 11, 14), '14 nov 2026',
     'K/DA actúa en la ceremonia de apertura de la final del Mundial en el '
     'Barclays Center, junto a True Damage. Soyeon participa en ambos '
     'grupos.', 9),
]


class Command(BaseCommand):
    help = 'Carga los datos de K/DA (voces, personajes, canciones e historia).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--forzar', action='store_true',
            help='Sobrescribe los campos aunque ya tengan contenido.',
        )

    def handle(self, *args, **opciones):
        self.forzar = opciones['forzar']
        with transaction.atomic():
            artistas = self.cargar_artistas()
            personajes = self.cargar_personajes(artistas)
            self.cargar_canciones(artistas, personajes)
            self.cargar_historia()
        self.stdout.write(self.style.SUCCESS(
            f'Listo: {Artista.objects.count()} artistas, '
            f'{Personaje.objects.count()} personajes, '
            f'{Cancion.objects.count()} canciones, '
            f'{Historia.objects.count()} hitos de historia.'
        ))

    def completar(self, objeto, **campos):
        """Rellena campos vacíos (o todos con --forzar) y guarda si cambió."""
        cambiado = False
        for campo, valor in campos.items():
            actual = getattr(objeto, campo)
            vacio = actual in ('', None, 0) or (
                campo == 'color' and actual == COLOR_POR_DEFECTO)
            if (vacio or self.forzar) and actual != valor:
                setattr(objeto, campo, valor)
                cambiado = True
        if cambiado:
            objeto.save()
        return objeto

    def cargar_artistas(self):
        resultado = {}
        for nombre, pais, grupo, bio in ARTISTAS:
            artista = Artista.objects.filter(nombre__iexact=nombre).first()
            if artista is None:
                artista = Artista.objects.create(nombre=nombre)
            self.completar(artista, pais=pais, grupo=grupo, biografia=bio)
            resultado[nombre] = artista
        return resultado

    def cargar_personajes(self, artistas):
        resultado = {}
        for nombre, orden, color, rol, desc, voces in PERSONAJES:
            personaje = Personaje.objects.filter(nombre__iexact=nombre).first()
            if personaje is None:
                personaje = Personaje.objects.create(nombre=nombre)
            self.completar(personaje, orden=orden, color=color, rol=rol,
                           descripcion=desc)
            personaje.artistas.add(*[artistas[v] for v in voces])
            resultado[nombre] = personaje
        return resultado

    def cargar_canciones(self, artistas, personajes):
        for titulo, anio, album, desc, destacada, voces, pjs in CANCIONES:
            cancion = Cancion.objects.filter(titulo__iexact=titulo).first()
            if cancion is None:
                cancion = Cancion.objects.create(titulo=titulo, anio=anio)
            self.completar(cancion, anio=anio, album=album, descripcion=desc)
            if destacada and not cancion.destacada:
                cancion.destacada = True
                cancion.save()
            cancion.artistas.add(*[artistas[v] for v in voces])
            cancion.personajes.add(*[personajes[p] for p in pjs])

    def cargar_historia(self):
        for titulo, fecha, etiqueta, desc, orden in HISTORIA:
            hito = Historia.objects.filter(titulo__iexact=titulo).first()
            if hito is None:
                hito = Historia.objects.create(titulo=titulo, descripcion=desc)
            self.completar(hito, fecha=fecha, etiqueta=etiqueta,
                           descripcion=desc, orden=orden)
