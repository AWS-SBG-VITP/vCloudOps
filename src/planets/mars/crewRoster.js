import adityaFrame from './assets/crew/processed/framed/aditya-katare.webp'
import aryanKhadeFrame from './assets/crew/processed/framed/aryan-khade.webp'
import sarthakFrame from './assets/crew/processed/framed/sarthak-gapate.webp'
import ruturajFrame from './assets/crew/processed/framed/ruturaj.webp'
import mayankFrame from './assets/crew/processed/framed/mayank-anand.webp'
import aryanDurgudeFrame from './assets/crew/processed/framed/aryan-durgude.webp'
import mrugeshFrame from './assets/crew/processed/framed/mrugesh-kulkarni.webp'
import prayagFrame from './assets/crew/processed/framed/prayag-lohakare.webp'
import pruthviFrame from './assets/crew/processed/framed/pruthvi-gangapure.webp'
import sanskarFrame from './assets/crew/processed/framed/sanskar-dhonde.webp'
import saraFrame from './assets/crew/processed/framed/sara-tamboli.webp'
import arnavFrame from './assets/crew/processed/framed/arnav-agarwal.webp'

const portrait = (id, name, role, frameImage, options = {}) => ({
  id,
  name,
  role,
  frameImage,
  cutoutImage: options.cutoutImage,
  facePosition: options.facePosition ?? '50% 35%',
  cutoutPosition: options.cutoutPosition ?? '50% 100%',
  cutoutScale: options.cutoutScale ?? 1,
  accent: options.accent ?? 'mars',
})

export const crewMembers = {
  core: [
    portrait('aditya-katare', 'Aditya Katare', 'President', adityaFrame, { accent: 'lead' }),
    portrait('aryan-khade', 'Aryan Khade', 'Vice President', aryanKhadeFrame, { facePosition: '50% 38%', accent: 'lead' }),
    portrait('sarthak-gapate', 'Sarthak Gapate', 'Secretary', sarthakFrame, { facePosition: '50% 35%' }),
    portrait('ruturaj', 'Ruturaj', 'Event Coordinator', ruturajFrame, { facePosition: '50% 28%' }),
    portrait('mayank-anand', 'Mayank Anand', 'PRO', mayankFrame, { facePosition: '50% 24%' }),
    portrait('aryan-durgude', 'Aryan Durgude', 'Creative Director', aryanDurgudeFrame, { facePosition: '50% 31%' }),
  ],
  cloud: [
    portrait('mrugesh-kulkarni', 'Mrugesh Kulkarni', 'Head', mrugeshFrame, { facePosition: '50% 25%' }),
    portrait('prayag-lohakare', 'Prayag Lohakare', 'Co-Head', prayagFrame, { facePosition: '50% 26%' }),
    portrait('pruthvi-gangapure', 'Pruthvi Gangapure', 'Co-Head', pruthviFrame, { facePosition: '50% 25%' }),
  ],
  app: [
    portrait('sanskar-dhonde', 'Sanskar Dhonde', 'Head', sanskarFrame, { facePosition: '50% 28%' }),
    portrait('sara-tamboli', 'Sara Tamboli', 'Co-Head', saraFrame, { facePosition: '50% 27%' }),
    portrait('arnav-agarwal', 'Arnav Agarwal', 'Co-Head', arnavFrame, { facePosition: '50% 23%' }),
  ],
}
