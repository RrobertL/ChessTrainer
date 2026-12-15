import bpy as b, math as m
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=36;s.cycles.use_denoising=False;s.render.film_transparent=True
s.render.resolution_x=1250;s.render.resolution_y=1050
s.world=b.data.worlds.new('w');s.world.color=(.24,)*3
def mat(c,metal=0):
 a=b.data.materials.new('m');a.diffuse_color=(*c,1);a.metallic=metal;a.roughness=.29;return a
black=mat((.022,.021,.021),.28);grey=mat((.115,.112,.105),.28);gold=mat((1,.40,.008),.62);white=mat((.94,.87,.71),.13)
def finish(o,a,r=.018):
 o.data.materials.append(a);v=o.modifiers.new('b','BEVEL');v.width=r;v.segments=3;o.modifiers.new('n','WEIGHTED_NORMAL')
def box(x,y,z,w,h,d,a,r=.018):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.dimensions=(w,h,d);b.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(o,a,r)
box(0,0,-.235,5.13,5.13,.34,black,.085)
box(0,0,-.12,5.12,5.12,.032,gold)
for i in range(-2,3):
 for j in range(-2,3):box(i,j,-.045,.995,.995,.1,gold if (i,j)==(-1,0) else grey if (i+j)%2 else black)
def piece(x,y,a,k):
 p=[(.32,0),(.38,.03),(.39,.09),(.37,.13),(.34,.15),(.34,.18),(.36,.2),(.34,.24),(.28,.28),(.21,.39),(.16,.6),(.14,.84),(.16,.98),(.23,1.02),(.27,1.06),(.27,1.1),(.22,1.14),(.22,1.18),(.29,1.21),(.29,1.27),(.23,1.3),(.3,1.54),(.29,1.6),(.12,1.65),(0,1.65)] if k else [(.27,0),(.315,.04),(.315,.1),(.29,.14),(.25,.15),(.27,.18),(.2,.24),(.12,.43),(.11,.52),(.21,.56),(.21,.61),(.13,.65),(0,.66)]
 v=[(x+r*m.cos(i*m.pi/40),y+r*m.sin(i*m.pi/40),z) for r,z in p for i in range(80)]
 f=[(j+i,j+(i+1)%80,j+(i+1)%80+80,j+i+80) for j in range(0,len(v)-80,80) for i in range(80)]
 d=b.data.meshes.new('p');d.from_pydata(v,[],f);o=b.data.objects.new('p',d);s.collection.objects.link(o)
 for poly in d.polygons:poly.use_smooth=True
 finish(o,a,.009)
 if k:
  box(x,y,1.83,.109,.11,.43,a);box(x,y,1.9,.34,.111,.105,a)
 else:
  b.ops.mesh.primitive_uv_sphere_add(radius=.244,location=(x,y,.83));b.ops.object.shade_smooth();finish(b.context.object,a)
piece(-1,0,white,1);piece(1,1,black,1);piece(1,-1,gold,0)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,pow,col,size in [((-4,-4,7),750,(1,.94,.83),4),((1,4,5),1000,(1,.69,.32),3),((5,-2,4),480,(.9,.93,1),3)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=pow;o.data.color=col;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,0))
b.ops.object.camera_add(location=(7,-10,10));s.camera=b.context.object;aim(s.camera,(0,0,.65));s.camera.data.type='ORTHO';s.camera.data.ortho_scale=7.35
s.render.filepath='/workspace/work/art.png';b.ops.render.render(write_still=True)
