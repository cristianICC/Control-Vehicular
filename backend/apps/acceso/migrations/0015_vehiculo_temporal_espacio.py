from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("acceso", "0014_qrsesion_destinatario"),
        ("parqueos", "0004_remove_reserva_espacio_remove_reserva_vehiculo_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="vehiculotemporal",
            name="espacio_parqueo",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="vehiculos_temporales",
                to="parqueos.espacioparqueo",
            ),
        ),
    ]
