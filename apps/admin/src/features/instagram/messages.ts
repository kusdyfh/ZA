import { defineMessages } from '@/lib/i18n';

export const instagramMessages = defineMessages(
  {
    title: 'Instagram',
    description:
      'The posts in the homepage’s “Follow along” section. Each one is a picture that opens the post on Instagram.',
    couldNotLoad: 'Couldn’t load the Instagram posts',

    addTitle: 'Add a post',
    addHint:
      'It goes first. The homepage shows 4 posts, so with 4 already there, adding one removes the oldest.',
    pictureLabel: 'Picture',
    pictureHint:
      'JPEG, PNG, WEBP or GIF, up to 10 MB. It is shown as a square, cut from the middle.',
    choosePicture: 'Choose a picture',
    changePicture: 'Change the picture',
    pictureRequired: 'Choose the post’s picture.',
    pictureType:
      'This kind of file can’t be used. Choose a JPEG, PNG, WEBP or GIF picture (a screenshot of the post works too).',
    pictureTooBig: 'The picture is over 10 MB. Choose a smaller one.',
    linkLabel: 'Link to the post',
    linkHint: 'On Instagram, open the post, then Share → Copy link.',
    linkRequired: 'Paste the link to the post.',
    add: 'Add to the homepage',
    added: 'Added to the homepage',

    shownTitle: (count: number) => `On the homepage now (${count} of 4)`,
    shownHint:
      'Newest first. The account name and the button in this section come from “Contact & social”.',
    noPosts:
      'No posts yet. Until you add one, the section shows decorative tiles.',
    video: 'Video',
    post: (position: number) => `Instagram post ${position}`,
    opensInstagram: '(opens Instagram)',
    remove: 'Remove',
    removePost: (position: number) => `Remove post ${position}`,
    removeTitle: 'Remove this post?',
    removeConfirm:
      'It leaves the homepage and its picture is deleted from the store. The post on Instagram stays.',
    removed: 'Removed from the homepage',
    couldNotRemove: 'Couldn’t remove the post',
    viewHomepage: 'View the homepage',
  },
  {
    title: 'إنستغرام',
    description:
      'المنشورات التي تظهر في قسم «Follow along» في الصفحة الرئيسية. كل منشور صورة تفتح المنشور على إنستغرام.',
    couldNotLoad: 'تعذّر تحميل منشورات إنستغرام',

    addTitle: 'إضافة منشور',
    addHint:
      'يظهر المنشور الجديد أولًا. تعرض الصفحة الرئيسية 4 منشورات، فإذا كانت مكتملة تُزيل الإضافة أقدم منشور.',
    pictureLabel: 'الصورة',
    pictureHint:
      'JPEG أو PNG أو WEBP أو GIF، حتى 10 ميغابايت. تظهر مربّعة، مقصوصة من الوسط.',
    choosePicture: 'اختيار صورة',
    changePicture: 'تغيير الصورة',
    pictureRequired: 'اختر صورة المنشور.',
    pictureType:
      'لا يمكن استخدام هذا النوع من الملفات. اختر صورة JPEG أو PNG أو WEBP أو GIF (تصلح أيضًا لقطة شاشة للمنشور).',
    pictureTooBig: 'حجم الصورة أكبر من 10 ميغابايت. اختر صورة أصغر.',
    linkLabel: 'رابط المنشور',
    linkHint: 'في إنستغرام افتح المنشور، ثم مشاركة ← نسخ الرابط.',
    linkRequired: 'الصق رابط المنشور.',
    add: 'إضافة إلى الصفحة الرئيسية',
    added: 'أُضيف المنشور إلى الصفحة الرئيسية',

    shownTitle: (count: number) => `المعروض في الصفحة الرئيسية (${count} من 4)`,
    shownHint:
      'الأحدث أولًا. اسم الحساب والزر في هذا القسم يأتيان من «التواصل والحسابات».',
    noPosts:
      'لا توجد منشورات بعد. إلى أن تضيف منشورًا يعرض القسم مربعات زخرفية.',
    video: 'فيديو',
    post: (position: number) => `منشور إنستغرام رقم ${position}`,
    opensInstagram: '(يفتح إنستغرام)',
    remove: 'إزالة',
    removePost: (position: number) => `إزالة المنشور رقم ${position}`,
    removeTitle: 'إزالة هذا المنشور؟',
    removeConfirm:
      'يختفي من الصفحة الرئيسية وتُحذف صورته من المتجر. يبقى المنشور على إنستغرام كما هو.',
    removed: 'أُزيل المنشور من الصفحة الرئيسية',
    couldNotRemove: 'تعذّرت إزالة المنشور',
    viewHomepage: 'عرض الصفحة الرئيسية',
  },
);
