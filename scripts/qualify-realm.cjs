const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app } = require('electron');

app.whenReady().then(() => {
  let realm;
  let temporaryDirectory;
  let exitCode = 0;

  try {
    assert.strictEqual(process.versions.electron, '22.3.27', 'نسخة Electron مش مطابقة.');
    assert.match(process.versions.node, /^16\.17\./, 'نسخة Node المضمّنة مش مطابقة.');
    if (process.env.REALM_QUALIFICATION_PLATFORM) {
      assert.strictEqual(process.platform, process.env.REALM_QUALIFICATION_PLATFORM, 'نظام التشغيل الفعلي مش مطابق لهدف الاختبار.');
    }
    if (process.env.REALM_QUALIFICATION_ARCH) {
      assert.strictEqual(process.arch, process.env.REALM_QUALIFICATION_ARCH, 'معمارية Electron الفعلية مش مطابقة لهدف الاختبار.');
    }
    if (process.env.REALM_QUALIFICATION_SESSION === 'x11') {
      assert.ok(process.env.DISPLAY, 'جلسة X11 مش متاحة.');
    }
    if (process.env.REALM_QUALIFICATION_SESSION === 'wayland') {
      assert.ok(process.env.XDG_RUNTIME_DIR, 'مجلد جلسة Wayland مش متاح.');
      assert.ok(process.env.WAYLAND_DISPLAY, 'معرّف جلسة Wayland مش متاح.');
      assert.ok(
        fs.existsSync(path.join(process.env.XDG_RUNTIME_DIR, process.env.WAYLAND_DISPLAY)),
        'مقبس جلسة Wayland مش موجود.'
      );
    }

    temporaryDirectory = fs.mkdtempSync(path.join(app.getPath('temp'), 'realm-qualification-'));
    const realmPath = path.join(temporaryDirectory, 'qualification.realm');
    const Realm = require('realm');
    const schema = [{
      name: 'QualificationRecord',
      primaryKey: 'id',
      properties: { id: 'int', value: 'string' },
    }];

    realm = new Realm({ path: realmPath, schema });
    realm.write(() => realm.create('QualificationRecord', { id: 1, value: 'نجاح' }));
    assert.strictEqual(
      realm.objects('QualificationRecord').filtered('id == $0', 1)[0].value,
      'نجاح',
      'القراءة بعد الكتابة فشلت.'
    );
    realm.close();
    realm = undefined;

    realm = new Realm({ path: realmPath, schema });
    assert.strictEqual(
      realm.objects('QualificationRecord').filtered('id == $0', 1)[0].value,
      'نجاح',
      'القراءة بعد إعادة فتح القاعدة فشلت.'
    );
    realm.close();
    realm = undefined;

    console.log(`نجح اختبار Realm على ${process.platform}/${process.arch} مع Electron ${process.versions.electron} وNode ${process.versions.node}.`);
  } catch (error) {
    console.error('فشل اختبار Realm:', error);
    exitCode = 1;
  } finally {
    if (realm) {
      try {
        realm.close();
      } catch (error) {
        console.error('تعذر إغلاق قاعدة التأهيل بنظافة:', error);
        exitCode = 1;
      }
    }
    if (temporaryDirectory) {
      try {
        fs.rmSync(temporaryDirectory, { recursive: true, force: true });
      } catch (error) {
        console.error('تعذر تنظيف ملفات التأهيل المؤقتة:', error);
        exitCode = 1;
      }
    }
    app.exit(exitCode);
  }
}).catch((error) => {
  console.error('فشل بدء اختبار Realm:', error);
  app.exit(1);
});
